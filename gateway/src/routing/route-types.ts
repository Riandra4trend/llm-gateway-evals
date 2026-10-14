import type { TAttemptOutcome } from "@lge/contracts";
import type { TProviderAdapter } from "../providers/provider-types";
import type { TCircuitBreaker } from "./circuit-breaker";
import type { TDeadline } from "./deadline";

export type TRouteTarget = {
	providerId: string;
	model: string;
};

export type TProviderRuntime = {
	adapter: TProviderAdapter;
	breaker: TCircuitBreaker;
	timeoutMs: number;
	firstTokenTimeoutMs: number;
	idleTimeoutMs: number;
	maxRetries: number;
};

export type TAttemptRecord = {
	providerId: string;
	model: string;
	attempt: number;
	outcome: TAttemptOutcome;
	status: number | null;
	startedAt: number;
	endedAt: number;
};

export type TAttemptContext = {
	target: TRouteTarget;
	runtime: TProviderRuntime;
	signal: AbortSignal;
	attempt: number;
};

export type TRouteResult<T> = {
	value: T;
	target: TRouteTarget;
	runtime: TProviderRuntime;
	attempts: ReadonlyArray<TAttemptRecord>;
	controller: AbortController;
	detachDeadline: () => void;
};

export type TRouteRequest<T> = {
	chain: ReadonlyArray<TRouteTarget>;
	deadline: TDeadline;
	fallback: boolean;
	timeoutOf: (runtime: TProviderRuntime) => number;
	run: (context: TAttemptContext) => Promise<T>;
	onAttempt?: (record: TAttemptRecord) => void;
};
