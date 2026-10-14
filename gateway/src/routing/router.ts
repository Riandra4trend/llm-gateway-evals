import { ATTEMPT_OUTCOME, BREAKER_STATE, ERROR_CODE, type TAttemptOutcome } from "@lge/contracts";
import { A } from "@mobily/ts-belt";
import { match } from "ts-pattern";
import type { TClock } from "../platform/clock";
import { type EGatewayError, gatewayError } from "../platform/errors";
import { providerError, toProviderError } from "../providers/provider-error";
import { linkedController, type TDeadline } from "./deadline";
import { backoffDelayMs, policyFor, type TRetryOptions } from "./retry-policy";

import type {
	TAttemptRecord,
	TProviderRuntime,
	TRouteRequest,
	TRouteResult,
	TRouteTarget,
} from "./route-types";

export type {
	TAttemptContext,
	TAttemptRecord,
	TProviderRuntime,
	TRouteRequest,
	TRouteResult,
	TRouteTarget,
} from "./route-types";

export type TRouterDeps = {
	clock: TClock;
	random: () => number;
	retry: TRetryOptions;
	providers: ReadonlyMap<string, TProviderRuntime>;
	onAttempt: (record: TAttemptRecord) => void;
};

export type TRouter = {
	route: <T>(request: TRouteRequest<T>) => Promise<TRouteResult<T>>;
};

export class EClientClosed extends Error {}

export const attemptDetails = (attempts: ReadonlyArray<TAttemptRecord>): Record<string, unknown> => ({
	attempts: A.map(attempts, (attempt) => ({
		provider: attempt.providerId,
		model: attempt.model,
		outcome: attempt.outcome,
		status: attempt.status,
	})),
});

const exhausted = (
	deadline: TDeadline,
	attempts: ReadonlyArray<TAttemptRecord>,
): EGatewayError | EClientClosed =>
	match(A.last(attempts)?.outcome)
		.when(
			() => deadline.clientGone(),
			() => new EClientClosed(),
		)
		.when(
			() => deadline.expired(),
			() => gatewayError(ERROR_CODE.DEADLINE_EXCEEDED, attemptDetails(attempts)),
		)
		.with(ATTEMPT_OUTCOME.BAD_REQUEST, () =>
			gatewayError(ERROR_CODE.UPSTREAM_REJECTED, attemptDetails(attempts)),
		)
		.otherwise(() => gatewayError(ERROR_CODE.PROVIDERS_UNAVAILABLE, attemptDetails(attempts)));

export const createRouter = (deps: TRouterDeps): TRouter => {
	const record = (
		notify: ((entry: TAttemptRecord) => void) | undefined,
		target: TRouteTarget,
		previous: ReadonlyArray<TAttemptRecord>,
		outcome: TAttemptOutcome,
		status: number | null,
		startedAt: number,
	): ReadonlyArray<TAttemptRecord> => {
		const entry: TAttemptRecord = {
			providerId: target.providerId,
			model: target.model,
			attempt: A.length(previous) + 1,
			outcome,
			status,
			startedAt,
			endedAt: deps.clock.now(),
		};
		deps.onAttempt(entry);
		notify?.(entry);
		return A.append(previous, entry);
	};

	const route = async <T>(request: TRouteRequest<T>): Promise<TRouteResult<T>> => {
		const step = async (
			index: number,
			retry: number,
			attempts: ReadonlyArray<TAttemptRecord>,
		): Promise<TRouteResult<T>> => {
			const target = A.get(request.chain, index) ?? undefined;
			const runtime = target === undefined ? undefined : deps.providers.get(target.providerId);
			if (
				target === undefined ||
				runtime === undefined ||
				(index > 0 && !request.fallback) ||
				request.deadline.signal.aborted
			) {
				throw exhausted(request.deadline, attempts);
			}
			if (!runtime.breaker.tryAcquire()) {
				return step(
					index + 1,
					0,
					record(request.onAttempt, target, attempts, ATTEMPT_OUTCOME.CIRCUIT_OPEN, null, deps.clock.now()),
				);
			}
			const { controller, unlink } = linkedController(request.deadline.signal);
			const timeoutMs = Math.min(request.timeoutOf(runtime), request.deadline.remainingMs());
			const cancelTimeout = deps.clock.setTimer(timeoutMs, (): void =>
				controller.abort(providerError(ATTEMPT_OUTCOME.TIMEOUT)),
			);
			const startedAt = deps.clock.now();
			try {
				const value = await request.run({
					target,
					runtime,
					signal: controller.signal,
					attempt: A.length(attempts) + 1,
				});
				cancelTimeout();
				runtime.breaker.onSuccess();
				const done = record(request.onAttempt, target, attempts, ATTEMPT_OUTCOME.OK, null, startedAt);
				return { value, target, runtime, attempts: done, controller, detachDeadline: unlink };
			} catch (error) {
				cancelTimeout();
				const failure = toProviderError(error, controller.signal);
				controller.abort(failure);
				unlink();
				const policy = policyFor(failure.outcome);
				if (policy.countsAgainstProvider) {
					runtime.breaker.onFailure();
				} else {
					runtime.breaker.onNeutral();
				}
				const failed = record(
					request.onAttempt,
					target,
					attempts,
					failure.outcome,
					failure.status,
					startedAt,
				);
				if (request.deadline.signal.aborted || !policy.tryNextProvider) {
					throw exhausted(request.deadline, failed);
				}
				const delay = backoffDelayMs(retry, deps.retry, deps.random, failure.retryAfterMs);
				const retrySame =
					policy.retrySameProvider &&
					retry < runtime.maxRetries &&
					runtime.breaker.snapshot().state === BREAKER_STATE.CLOSED &&
					delay < request.deadline.remainingMs();
				if (!retrySame) {
					return step(index + 1, 0, failed);
				}
				await deps.clock.sleep(delay, request.deadline.signal).catch((): undefined => undefined);
				return step(index, retry + 1, failed);
			}
		};
		return step(0, 0, []);
	};

	return { route };
};
