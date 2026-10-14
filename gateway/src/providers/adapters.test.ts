import { ATTEMPT_OUTCOME, CHAT_ROLE, FINISH_REASON, mapPresent, PROVIDER_TRUST } from "@lge/contracts";
import { A } from "@mobily/ts-belt";
import { describe, expect, it } from "vitest";
import { createVirtualClock, type TVirtualClock } from "../platform/virtual-clock";
import { SIM_FAULT, type TSimFault } from "../simulator/sim-types";
import { createSimulator } from "../simulator/simulator-fetch";
import type { TAdapterOptions } from "./adapter-options";
import { createAnthropicAdapter } from "./anthropic/anthropic-adapter";
import { createGeminiAdapter } from "./gemini/gemini-adapter";
import { createOllamaAdapter } from "./ollama/ollama-adapter";
import { createOpenAiAdapter } from "./openai/openai-adapter";
import { EProviderError, providerError } from "./provider-error";
import {
	PROVIDER_EVENT,
	type TProviderAdapter,
	type TProviderCall,
	type TProviderEvent,
} from "./provider-types";

const HOSTS = {
	"openai-sim.invalid": "openai-sim",
	"anthropic-sim.invalid": "anthropic-sim",
	"gemini-sim.invalid": "gemini-sim",
	"ollama-sim.invalid:11434": "ollama-sim",
};

type TSetup = {
	adapters: ReadonlyArray<TProviderAdapter>;
	simulator: ReturnType<typeof createSimulator>;
	clock: TVirtualClock;
};

const setup = (): TSetup => {
	const clock = createVirtualClock(Date.UTC(2026, 9, 14, 3, 0));
	const simulator = createSimulator({ clock, hosts: HOSTS });
	const options = (id: string, baseUrl: string): TAdapterOptions => ({
		id,
		trust: PROVIDER_TRUST.EXTERNAL,
		baseUrl,
		apiKey: "sk-test-key",
		fetch: simulator.fetch,
		clock,
	});
	return {
		simulator,
		clock,
		adapters: [
			createOpenAiAdapter(options("openai-sim", "https://openai-sim.invalid/v1")),
			createAnthropicAdapter(options("anthropic-sim", "https://anthropic-sim.invalid/v1")),
			createGeminiAdapter(options("gemini-sim", "https://gemini-sim.invalid/v1beta")),
			createOllamaAdapter(options("ollama-sim", "http://ollama-sim.invalid:11434")),
		],
	};
};

const call = (overrides: Partial<TProviderCall> = {}): TProviderCall => ({
	model: "sim-fast",
	messages: [
		{ role: CHAT_ROLE.SYSTEM, content: "Jawab singkat dan sopan." },
		{ role: CHAT_ROLE.USER, content: "Tolong cek status pengiriman paket saya ke Bandung." },
	],
	maxTokens: 256,
	temperature: 0,
	topP: null,
	stop: [],
	seed: null,
	jsonMode: false,
	signal: new AbortController().signal,
	...overrides,
});

const collect = async (events: AsyncIterable<TProviderEvent>): Promise<ReadonlyArray<TProviderEvent>> => {
	const items: Array<TProviderEvent> = [];
	for await (const event of events) {
		items.push(event);
	}
	return items;
};

const failWith = (
	simulator: ReturnType<typeof createSimulator>,
	providerId: string,
	fault: TSimFault,
): void =>
	simulator.setFaults({
		windows: [{ providerId, from: 0, to: Number.MAX_SAFE_INTEGER, fault, rate: 1 }],
		backgroundErrorRate: 0,
	});

describe.each([0, 1, 2, 3])("adapter %i against the protocol simulator", (index) => {
	it("completes with text, usage and a stop reason", async () => {
		const { adapters, simulator } = setup();
		const adapter = adapters[index] as TProviderAdapter;
		const result = await adapter.complete(call());
		expect(result.text.length).toBeGreaterThan(20);
		expect(result.finishReason).toBe(FINISH_REASON.STOP);
		expect(result.usage?.inputTokens).toBeGreaterThan(0);
		expect(simulator.requests[0]?.turns[0]).toEqual({
			role: CHAT_ROLE.SYSTEM,
			content: "Jawab singkat dan sopan.",
		});
	});

	it("streams deltas that join to the same text, then finish and usage", async () => {
		const { adapters } = setup();
		const adapter = adapters[index] as TProviderAdapter;
		const complete = await adapter.complete(call());
		const events = await collect(adapter.stream(call()));
		const text = A.join(
			mapPresent(events, (event) => (event.type === PROVIDER_EVENT.DELTA ? event.text : undefined)),
			"",
		);
		expect(text).toBe(complete.text);
		expect(A.some(events, (event) => event.type === PROVIDER_EVENT.FINISH)).toBe(true);
		expect(A.some(events, (event) => event.type === PROVIDER_EVENT.USAGE)).toBe(true);
	});

	it("reports truncation as finish reason length", async () => {
		const { adapters } = setup();
		const result = await (adapters[index] as TProviderAdapter).complete(call({ maxTokens: 4 }));
		expect(result.finishReason).toBe(FINISH_REASON.LENGTH);
	});

	it("maps a 429 with Retry-After to a rate limit outcome", async () => {
		const { adapters, simulator } = setup();
		const adapter = adapters[index] as TProviderAdapter;
		failWith(simulator, adapter.id, SIM_FAULT.RATE_LIMITED);
		await expect(adapter.complete(call())).rejects.toMatchObject({
			outcome: ATTEMPT_OUTCOME.RATE_LIMITED,
			status: 429,
			retryAfterMs: 2_000,
		});
	});

	it("ends a hanging call with the abort reason it was given", async () => {
		const { adapters, simulator, clock } = setup();
		const adapter = adapters[index] as TProviderAdapter;
		failWith(simulator, adapter.id, SIM_FAULT.HANG);
		const controller = new AbortController();
		clock.setTimer(2_000, () => controller.abort(providerError(ATTEMPT_OUTCOME.TIMEOUT)));
		const failure = await adapter
			.complete(call({ signal: controller.signal }))
			.catch((error: unknown) => error);
		expect(failure).toBeInstanceOf(EProviderError);
		expect((failure as EProviderError).outcome).toBe(ATTEMPT_OUTCOME.TIMEOUT);
	});
});

describe("vendor specific errors", () => {
	it("maps Anthropic 529 to overloaded and Gemini 503 to server error", async () => {
		const { adapters, simulator } = setup();
		failWith(simulator, "anthropic-sim", SIM_FAULT.OVERLOADED);
		await expect((adapters[1] as TProviderAdapter).complete(call())).rejects.toMatchObject({
			outcome: ATTEMPT_OUTCOME.OVERLOADED,
			status: 529,
		});
		failWith(simulator, "gemini-sim", SIM_FAULT.OVERLOADED);
		await expect((adapters[2] as TProviderAdapter).complete(call())).rejects.toMatchObject({
			outcome: ATTEMPT_OUTCOME.SERVER_ERROR,
			status: 503,
		});
	});
});
