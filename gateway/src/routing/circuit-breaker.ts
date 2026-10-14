import { BREAKER_STATE, type TBreakerState } from "@lge/contracts";
import { A } from "@mobily/ts-belt";
import { match } from "ts-pattern";
import type { TClock } from "../platform/clock";

export type TBreakerOptions = {
	windowSize: number;
	minimumCalls: number;
	failureRateThreshold: number;
	cooldownMs: number;
};

export type TBreakerSnapshot = {
	state: TBreakerState;
	failureRate: number;
	windowCalls: number;
	openedAt: number | null;
	nextProbeAt: number | null;
};

export type TBreakerListener = (from: TBreakerState, to: TBreakerState) => void;

export type TCircuitBreaker = {
	tryAcquire: () => boolean;
	onSuccess: () => void;
	onFailure: () => void;
	onNeutral: () => void;
	snapshot: () => TBreakerSnapshot;
};

export const createCircuitBreaker = (
	options: TBreakerOptions,
	clock: TClock,
	onTransition: TBreakerListener = (): void => undefined,
): TCircuitBreaker => {
	let state: TBreakerState = BREAKER_STATE.CLOSED;
	let window: ReadonlyArray<boolean> = [];
	let openedAt: number | null = null;
	let probeInFlight = false;

	const moveTo = (next: TBreakerState): void => {
		const previous = state;
		state = next;
		if (previous !== next) {
			onTransition(previous, next);
		}
	};

	const failureRate = (): number =>
		A.isEmpty(window) ? 0 : A.length(A.filter(window, (failed) => failed)) / A.length(window);

	const open = (): void => {
		openedAt = clock.now();
		probeInFlight = false;
		moveTo(BREAKER_STATE.OPEN);
	};

	const tryAcquire = (): boolean =>
		match(state)
			.with(BREAKER_STATE.CLOSED, () => true)
			.with(BREAKER_STATE.OPEN, () => {
				if (clock.now() - (openedAt ?? 0) < options.cooldownMs) {
					return false;
				}
				moveTo(BREAKER_STATE.HALF_OPEN);
				probeInFlight = true;
				return true;
			})
			.with(BREAKER_STATE.HALF_OPEN, () => {
				if (probeInFlight) {
					return false;
				}
				probeInFlight = true;
				return true;
			})
			.exhaustive();

	const onSuccess = (): void =>
		match(state)
			.with(BREAKER_STATE.HALF_OPEN, () => {
				probeInFlight = false;
				window = [];
				openedAt = null;
				moveTo(BREAKER_STATE.CLOSED);
			})
			.otherwise(() => {
				window = A.sliceToEnd(A.append(window, false), -options.windowSize);
			});

	const onFailure = (): void =>
		match(state)
			.with(BREAKER_STATE.HALF_OPEN, () => open())
			.otherwise(() => {
				window = A.sliceToEnd(A.append(window, true), -options.windowSize);
				if (
					state === BREAKER_STATE.CLOSED &&
					A.length(window) >= options.minimumCalls &&
					failureRate() >= options.failureRateThreshold
				) {
					open();
				}
			});

	const onNeutral = (): void => {
		if (state === BREAKER_STATE.HALF_OPEN) {
			probeInFlight = false;
		}
	};

	const snapshot = (): TBreakerSnapshot => ({
		state,
		failureRate: failureRate(),
		windowCalls: A.length(window),
		openedAt,
		nextProbeAt: state === BREAKER_STATE.OPEN && openedAt !== null ? openedAt + options.cooldownMs : null,
	});

	return { tryAcquire, onSuccess, onFailure, onNeutral, snapshot };
};
