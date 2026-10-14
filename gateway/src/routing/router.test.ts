import { ATTEMPT_OUTCOME, BREAKER_STATE, CHAT_ROLE, ERROR_CODE } from "@lge/contracts";
import { A } from "@mobily/ts-belt";
import { describe, expect, it } from "vitest";
import { createVirtualClock, type TVirtualClock } from "../platform/virtual-clock";
import {
	createFakeProvider,
	FAKE_STEP,
	type TFakeProvider,
	type TFakeStep,
} from "../providers/fake/fake-provider";
import type { TProviderCall, TProviderResult } from "../providers/provider-types";
import { createCircuitBreaker } from "./circuit-breaker";
import { createDeadline } from "./deadline";
import { backoffDelayMs } from "./retry-policy";
import { createRouter, type TAttemptRecord, type TProviderRuntime, type TRouteResult } from "./router";

type THarness = {
	clock: TVirtualClock;
	primary: TFakeProvider;
	secondary: TFakeProvider;
	runtimes: ReadonlyMap<string, TProviderRuntime>;
	attempts: Array<TAttemptRecord>;
	complete: (fallback?: boolean, deadlineMs?: number) => Promise<TRouteResult<TProviderResult>>;
};

const call = (signal: AbortSignal): TProviderCall => ({
	model: "m",
	messages: [{ role: CHAT_ROLE.USER, content: "Halo" }],
	maxTokens: 64,
	temperature: 0,
	topP: null,
	stop: [],
	seed: null,
	jsonMode: false,
	signal,
});

const harness = (
	primarySteps: ReadonlyArray<TFakeStep>,
	secondarySteps: ReadonlyArray<TFakeStep> = [],
	maxRetries = 0,
): THarness => {
	const clock = createVirtualClock(0);
	const breakerOptions = { windowSize: 10, minimumCalls: 3, failureRateThreshold: 0.5, cooldownMs: 30_000 };
	const primary = createFakeProvider({ id: "primary", clock, steps: primarySteps });
	const secondary = createFakeProvider({ id: "secondary", clock, steps: secondarySteps });
	const runtime = (provider: TFakeProvider): TProviderRuntime => ({
		adapter: provider,
		breaker: createCircuitBreaker(breakerOptions, clock),
		timeoutMs: 2_000,
		firstTokenTimeoutMs: 1_000,
		idleTimeoutMs: 1_000,
		maxRetries,
	});
	const runtimes = new Map([
		["primary", runtime(primary)],
		["secondary", runtime(secondary)],
	]);
	const attempts: Array<TAttemptRecord> = [];
	const router = createRouter({
		clock,
		random: () => 0.5,
		retry: { baseDelayMs: 200, maxDelayMs: 2_000 },
		providers: runtimes,
		onAttempt: (entry) => attempts.push(entry),
	});
	const complete = async (fallback = true, deadlineMs = 10_000): Promise<TRouteResult<TProviderResult>> => {
		const deadline = createDeadline(clock, deadlineMs, new AbortController().signal);
		try {
			return await router.route({
				chain: [
					{ providerId: "primary", model: "m" },
					{ providerId: "secondary", model: "m" },
				],
				deadline,
				fallback,
				timeoutOf: (entry) => entry.timeoutMs,
				run: (context) => context.runtime.adapter.complete(call(context.signal)),
			});
		} finally {
			deadline.dispose();
		}
	};
	return { clock, primary, secondary, runtimes, attempts, complete };
};

const outcomes = (attempts: ReadonlyArray<TAttemptRecord>): ReadonlyArray<string> =>
	A.map(attempts, (attempt) => `${attempt.providerId}:${attempt.outcome}`);

const serverError: TFakeStep = { kind: FAKE_STEP.FAIL, outcome: ATTEMPT_OUTCOME.SERVER_ERROR, status: 503 };

describe("router fallback", () => {
	it("falls back to the next provider when the first returns a 5xx", async () => {
		const { complete, attempts } = harness([serverError]);
		const result = await complete();
		expect(result.target.providerId).toBe("secondary");
		expect(result.value.text).toBe("Echo: Halo");
		expect(outcomes(attempts)).toEqual(["primary:server_error", "secondary:ok"]);
	});

	it("times a hanging provider out and falls back within the deadline", async () => {
		const { complete, attempts, clock } = harness([{ kind: FAKE_STEP.HANG }]);
		const result = await complete();
		expect(result.target.providerId).toBe("secondary");
		expect(outcomes(attempts)).toEqual(["primary:timeout", "secondary:ok"]);
		expect(clock.now()).toBe(2_000);
	});

	it("retries the same provider after a jittered backoff when retries are allowed", async () => {
		const { complete, attempts, clock } = harness([serverError, { kind: FAKE_STEP.OK }], [], 1);
		const result = await complete();
		expect(result.target.providerId).toBe("primary");
		expect(outcomes(attempts)).toEqual(["primary:server_error", "primary:ok"]);
		expect(clock.now()).toBe(100);
	});

	it("waits for Retry-After before retrying a rate-limited provider", async () => {
		const limited: TFakeStep = {
			kind: FAKE_STEP.FAIL,
			outcome: ATTEMPT_OUTCOME.RATE_LIMITED,
			status: 429,
			retryAfterMs: 1_500,
		};
		const { complete, clock } = harness([limited, { kind: FAKE_STEP.OK }], [], 1);
		await complete();
		expect(clock.now()).toBe(1_500);
	});

	it("does not fall back or blame the provider when it rejects the request as invalid", async () => {
		const { complete, secondary, runtimes } = harness([
			{ kind: FAKE_STEP.FAIL, outcome: ATTEMPT_OUTCOME.BAD_REQUEST, status: 400 },
		]);
		await expect(complete()).rejects.toMatchObject({ code: ERROR_CODE.UPSTREAM_REJECTED });
		expect(secondary.calls).toHaveLength(0);
		expect(runtimes.get("primary")?.breaker.snapshot().failureRate).toBe(0);
	});

	it("reports every attempt when the whole chain fails", async () => {
		const { complete } = harness([serverError], [serverError]);
		await expect(complete()).rejects.toMatchObject({
			code: ERROR_CODE.PROVIDERS_UNAVAILABLE,
			details: {
				attempts: [
					{ provider: "primary", outcome: ATTEMPT_OUTCOME.SERVER_ERROR, status: 503 },
					{ provider: "secondary", outcome: ATTEMPT_OUTCOME.SERVER_ERROR, status: 503 },
				],
			},
		});
	});

	it("stops at the request deadline", async () => {
		const { complete, clock } = harness([{ kind: FAKE_STEP.HANG }], [{ kind: FAKE_STEP.HANG }]);
		await expect(complete(true, 3_000)).rejects.toMatchObject({ code: ERROR_CODE.DEADLINE_EXCEEDED });
		expect(clock.now()).toBe(3_000);
	});

	it("never calls the second provider when fallback is off", async () => {
		const { complete, secondary } = harness([serverError]);
		await expect(complete(false)).rejects.toMatchObject({ code: ERROR_CODE.PROVIDERS_UNAVAILABLE });
		expect(secondary.calls).toHaveLength(0);
	});
});

describe("circuit breaker in the route", () => {
	it("opens after repeated failures, skips the provider, then recovers through a half-open probe", async () => {
		const { complete, attempts, runtimes, clock, primary } = harness([
			serverError,
			serverError,
			serverError,
			{ kind: FAKE_STEP.OK },
		]);
		await complete();
		await complete();
		await complete();
		expect(runtimes.get("primary")?.breaker.snapshot().state).toBe(BREAKER_STATE.OPEN);
		attempts.length = 0;
		await complete();
		expect(outcomes(attempts)).toEqual(["primary:circuit_open", "secondary:ok"]);
		expect(primary.calls).toHaveLength(3);
		await clock.advanceBy(30_000);
		attempts.length = 0;
		const recovered = await complete();
		expect(recovered.target.providerId).toBe("primary");
		expect(runtimes.get("primary")?.breaker.snapshot().state).toBe(BREAKER_STATE.CLOSED);
	});
});

describe("backoffDelayMs", () => {
	it("uses full jitter under an exponential ceiling and honours Retry-After", () => {
		const options = { baseDelayMs: 200, maxDelayMs: 2_000 };
		expect(backoffDelayMs(0, options, () => 1, null)).toBe(200);
		expect(backoffDelayMs(3, options, () => 1, null)).toBe(1_600);
		expect(backoffDelayMs(6, options, () => 1, null)).toBe(2_000);
		expect(backoffDelayMs(2, options, () => 0, null)).toBe(0);
		expect(backoffDelayMs(0, options, () => 0.5, 1_500)).toBe(1_500);
	});
});
