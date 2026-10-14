import {
	ATTEMPT_OUTCOME,
	CHAT_ROLE,
	FINISH_REASON,
	PROVIDER_KIND,
	PROVIDER_TRUST,
	type TAttemptOutcome,
	type TProviderTrust,
} from "@lge/contracts";
import { A } from "@mobily/ts-belt";
import { match } from "ts-pattern";
import type { TClock } from "../../platform/clock";
import { type EProviderError, providerError, toProviderError } from "../provider-error";
import {
	deltaEvent,
	finishEvent,
	type TProviderAdapter,
	type TProviderCall,
	type TProviderEvent,
	type TProviderResult,
	type TProviderUsage,
	usageEvent,
} from "../provider-types";

export const FAKE_STEP = {
	OK: "ok",
	FAIL: "fail",
	HANG: "hang",
	STALL: "stall",
} as const;

export type TFakeStep =
	| { kind: typeof FAKE_STEP.OK; text?: string; latencyMs?: number; chunkDelayMs?: number }
	| {
			kind: typeof FAKE_STEP.FAIL;
			outcome: TAttemptOutcome;
			status?: number;
			retryAfterMs?: number;
			latencyMs?: number;
	  }
	| { kind: typeof FAKE_STEP.HANG }
	| { kind: typeof FAKE_STEP.STALL; afterChunks: number };

export type TFakeProviderOptions = {
	id: string;
	clock: TClock;
	trust?: TProviderTrust;
	steps?: ReadonlyArray<TFakeStep>;
	respond?: (call: TProviderCall) => string;
	chunkSize?: number;
};

export type TFakeProvider = TProviderAdapter & {
	calls: ReadonlyArray<TProviderCall>;
};

type TPlan = {
	latencyMs: number;
	error: EProviderError | null;
	text: string;
	chunkDelayMs: number;
	stallAfter: number | null;
};

const HANG_MS = 3_600_000;
const ECHO_PREFIX = "Echo: ";
const CHARS_PER_TOKEN = 4;
const DEFAULT_CHUNK_SIZE = 8;

export const echoLastUser = (call: TProviderCall): string =>
	ECHO_PREFIX +
	(A.last(A.filter(call.messages, (message) => message.role === CHAT_ROLE.USER))?.content ?? "");

const tokensOf = (text: string): number => Math.max(1, Math.ceil(text.length / CHARS_PER_TOKEN));

const chunksOf = (text: string, size: number): ReadonlyArray<string> =>
	A.makeWithIndex(Math.ceil(text.length / size), (index) => text.slice(index * size, (index + 1) * size));

const usageFor = (call: TProviderCall, text: string): TProviderUsage => ({
	inputTokens: A.reduce(call.messages, 0, (sum, message) => sum + tokensOf(message.content)),
	outputTokens: tokensOf(text),
});

export const createFakeProvider = (options: TFakeProviderOptions): TFakeProvider => {
	const calls: Array<TProviderCall> = [];
	const respond = options.respond ?? echoLastUser;
	const chunkSize = options.chunkSize ?? DEFAULT_CHUNK_SIZE;

	const planFor = (call: TProviderCall): TPlan => {
		calls.push(call);
		const steps = options.steps ?? [];
		const step = A.get(steps, Math.min(calls.length - 1, steps.length - 1)) ?? { kind: FAKE_STEP.OK };
		const ok: TPlan = { latencyMs: 0, error: null, text: "", chunkDelayMs: 0, stallAfter: null };
		return match(step)
			.with(
				{ kind: FAKE_STEP.OK },
				(value): TPlan => ({
					...ok,
					latencyMs: value.latencyMs ?? 0,
					text: value.text ?? respond(call),
					chunkDelayMs: value.chunkDelayMs ?? 0,
				}),
			)
			.with(
				{ kind: FAKE_STEP.FAIL },
				(value): TPlan => ({
					...ok,
					latencyMs: value.latencyMs ?? 0,
					error: providerError(value.outcome, value.status ?? null, value.retryAfterMs ?? null),
				}),
			)
			.with(
				{ kind: FAKE_STEP.HANG },
				(): TPlan => ({
					...ok,
					latencyMs: HANG_MS,
					error: providerError(ATTEMPT_OUTCOME.TIMEOUT),
				}),
			)
			.with(
				{ kind: FAKE_STEP.STALL },
				(value): TPlan => ({ ...ok, text: respond(call), stallAfter: value.afterChunks }),
			)
			.exhaustive();
	};

	const wait = async (ms: number, signal: AbortSignal): Promise<void> => {
		await options.clock.sleep(ms, signal).catch((error: unknown): never => {
			throw toProviderError(error, signal);
		});
	};

	const start = async (plan: TPlan, signal: AbortSignal): Promise<void> => {
		await wait(plan.latencyMs, signal);
		if (plan.error !== null) {
			throw plan.error;
		}
	};

	const complete = async (call: TProviderCall): Promise<TProviderResult> => {
		const plan = planFor(call);
		await start(plan, call.signal);
		return { text: plan.text, finishReason: FINISH_REASON.STOP, usage: usageFor(call, plan.text) };
	};

	const stream = async function* (call: TProviderCall): AsyncGenerator<TProviderEvent> {
		const plan = planFor(call);
		await start(plan, call.signal);
		for (const [piece, index] of A.zipWithIndex(chunksOf(plan.text, chunkSize))) {
			if (plan.stallAfter !== null && index >= plan.stallAfter) {
				await wait(HANG_MS, call.signal);
			}
			yield deltaEvent(piece);
			await wait(plan.chunkDelayMs, call.signal);
		}
		yield finishEvent(FINISH_REASON.STOP);
		yield usageEvent(usageFor(call, plan.text));
	};

	return {
		id: options.id,
		kind: PROVIDER_KIND.FAKE,
		trust: options.trust ?? PROVIDER_TRUST.EXTERNAL,
		complete,
		stream,
		calls,
	};
};
