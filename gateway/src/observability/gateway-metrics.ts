import {
	BREAKER_STATE,
	MS_PER_SECOND,
	type TAttemptOutcome,
	type TBreakerState,
	type TCacheResult,
	type TPiiKind,
	type TPiiMode,
	type TRateLimitKind,
	type TRequestStatus,
} from "@lge/contracts";
import { createMetricsRegistry } from "./metrics-registry";

export const METRIC = {
	REQUESTS: "gateway_requests_total",
	REQUEST_DURATION: "gateway_request_duration_seconds",
	TIME_TO_FIRST_TOKEN: "gateway_time_to_first_token_seconds",
	ATTEMPTS: "gateway_provider_attempts_total",
	TOKENS: "gateway_tokens_total",
	COST: "gateway_cost_rupiah_total",
	CACHE: "gateway_cache_lookups_total",
	PII: "gateway_pii_detections_total",
	RATE_LIMITED: "gateway_rate_limited_total",
	CIRCUIT_STATE: "gateway_circuit_state",
	CIRCUIT_TRANSITIONS: "gateway_circuit_transitions_total",
	BUILD_INFO: "gateway_build_info",
} as const;

export const METRIC_HELP = {
	REQUESTS: "Chat completion requests by alias and final status",
	REQUEST_DURATION: "Time from request to last byte, in seconds, by alias and stream flag",
	TIME_TO_FIRST_TOKEN: "Time from request to the first streamed token, in seconds, by provider",
	ATTEMPTS: "Provider attempts by provider and outcome",
	TOKENS: "Tokens reported by providers, by provider, model and direction",
	COST: "Spend in Rupiah by team and provider",
	CACHE: "Response cache lookups by result",
	PII: "Personal data findings by kind and guard mode",
	RATE_LIMITED: "Requests refused by a rate limit, by limit kind",
	CIRCUIT_STATE: "Circuit breaker state per provider: 0 closed, 1 half open, 2 open",
	CIRCUIT_TRANSITIONS: "Circuit breaker transitions per provider and target state",
	BUILD_INFO: "Build information; the value is always 1",
} as const;

const LATENCY_BUCKETS_SECONDS = [0.1, 0.25, 0.5, 1, 2, 4, 8, 16, 32];
const DIRECTION = { INPUT: "input", OUTPUT: "output" } as const;
const STREAM_LABEL = { TRUE: "true", FALSE: "false" } as const;

const STATE_VALUE: Record<TBreakerState, number> = {
	[BREAKER_STATE.CLOSED]: 0,
	[BREAKER_STATE.HALF_OPEN]: 1,
	[BREAKER_STATE.OPEN]: 2,
};

export type TGatewayMetrics = {
	requestFinished: (alias: string, status: TRequestStatus, stream: boolean, durationMs: number) => void;
	firstToken: (providerId: string, ttftMs: number) => void;
	attempt: (providerId: string, outcome: TAttemptOutcome) => void;
	tokens: (providerId: string, model: string, input: number, output: number) => void;
	cost: (team: string, providerId: string, rupiah: number) => void;
	cache: (result: TCacheResult) => void;
	pii: (kind: TPiiKind, mode: TPiiMode, count: number) => void;
	rateLimited: (limit: TRateLimitKind) => void;
	breaker: (providerId: string, state: TBreakerState) => void;
	breakerState: (providerId: string, state: TBreakerState) => void;
	render: () => string;
};

export const createGatewayMetrics = (version: string): TGatewayMetrics => {
	const registry = createMetricsRegistry();
	const requests = registry.counter(METRIC.REQUESTS, METRIC_HELP.REQUESTS);
	const duration = registry.histogram(
		METRIC.REQUEST_DURATION,
		METRIC_HELP.REQUEST_DURATION,
		LATENCY_BUCKETS_SECONDS,
	);
	const ttft = registry.histogram(
		METRIC.TIME_TO_FIRST_TOKEN,
		METRIC_HELP.TIME_TO_FIRST_TOKEN,
		LATENCY_BUCKETS_SECONDS,
	);
	const attempts = registry.counter(METRIC.ATTEMPTS, METRIC_HELP.ATTEMPTS);
	const tokens = registry.counter(METRIC.TOKENS, METRIC_HELP.TOKENS);
	const cost = registry.counter(METRIC.COST, METRIC_HELP.COST);
	const cache = registry.counter(METRIC.CACHE, METRIC_HELP.CACHE);
	const pii = registry.counter(METRIC.PII, METRIC_HELP.PII);
	const rateLimited = registry.counter(METRIC.RATE_LIMITED, METRIC_HELP.RATE_LIMITED);
	const circuitState = registry.gauge(METRIC.CIRCUIT_STATE, METRIC_HELP.CIRCUIT_STATE);
	const transitions = registry.counter(METRIC.CIRCUIT_TRANSITIONS, METRIC_HELP.CIRCUIT_TRANSITIONS);
	registry.gauge(METRIC.BUILD_INFO, METRIC_HELP.BUILD_INFO).set({ version }, 1);

	return {
		requestFinished: (alias, status, stream, durationMs): void => {
			requests.inc({ alias, status });
			duration.observe(
				{ alias, stream: stream ? STREAM_LABEL.TRUE : STREAM_LABEL.FALSE },
				durationMs / MS_PER_SECOND,
			);
		},
		firstToken: (providerId, ttftMs): void => ttft.observe({ provider: providerId }, ttftMs / MS_PER_SECOND),
		attempt: (providerId, outcome): void => attempts.inc({ provider: providerId, outcome }),
		tokens: (providerId, model, input, output): void => {
			tokens.inc({ provider: providerId, model, direction: DIRECTION.INPUT }, input);
			tokens.inc({ provider: providerId, model, direction: DIRECTION.OUTPUT }, output);
		},
		cost: (team, providerId, rupiah): void => cost.inc({ team, provider: providerId }, rupiah),
		cache: (result): void => cache.inc({ result }),
		pii: (kind, mode, count): void => pii.inc({ kind, mode }, count),
		rateLimited: (limit): void => rateLimited.inc({ limit }),
		breaker: (providerId, state): void => {
			circuitState.set({ provider: providerId }, STATE_VALUE[state]);
			transitions.inc({ provider: providerId, to: state });
		},
		breakerState: (providerId, state): void => circuitState.set({ provider: providerId }, STATE_VALUE[state]),
		render: registry.render,
	};
};
