export const ERROR_CODE = {
	VALIDATION: "validation_error",
	UNSUPPORTED_PARAMETER: "unsupported_parameter",
	INVALID_API_KEY: "invalid_api_key",
	KEY_REVOKED: "key_revoked",
	MODEL_NOT_ALLOWED: "model_not_allowed",
	UNKNOWN_MODEL: "unknown_model",
	RATE_LIMITED: "rate_limited",
	REQUEST_TOO_LARGE: "request_too_large",
	BUDGET_EXCEEDED: "budget_exceeded",
	PII_BLOCKED: "pii_blocked",
	UPSTREAM_REJECTED: "upstream_rejected",
	PROVIDERS_UNAVAILABLE: "providers_unavailable",
	DEADLINE_EXCEEDED: "deadline_exceeded",
	STREAM_INTERRUPTED: "stream_interrupted",
	UNAUTHORIZED: "unauthorized",
	NOT_FOUND: "not_found",
	PROMPT_NOT_FOUND: "prompt_not_found",
	PROMPT_VARIABLE_MISSING: "prompt_variable_missing",
	MODEL_NOT_PRICED: "model_not_priced",
	INTERNAL: "internal_error",
} as const;
export type TErrorCode = (typeof ERROR_CODE)[keyof typeof ERROR_CODE];

export const HEADER = {
	AUTHORIZATION: "authorization",
	CONTENT_TYPE: "content-type",
	REQUEST_ID: "x-request-id",
	TRACEPARENT: "traceparent",
	RETRY_AFTER: "retry-after",
	GATEWAY_PROVIDER: "x-gateway-provider",
	GATEWAY_MODEL: "x-gateway-model",
	GATEWAY_CACHE: "x-gateway-cache",
	GATEWAY_ATTEMPTS: "x-gateway-attempts",
	GATEWAY_PII: "x-gateway-pii",
	GATEWAY_COST: "x-gateway-cost-micro-idr",
	GATEWAY_BUDGET_REMAINING: "x-gateway-budget-remaining-idr",
	CACHE_CONTROL: "x-gateway-cache-control",
	FALLBACK_CONTROL: "x-gateway-fallback",
	TIMEOUT: "x-gateway-timeout-ms",
	RATELIMIT_LIMIT_REQUESTS: "x-ratelimit-limit-requests",
	RATELIMIT_REMAINING_REQUESTS: "x-ratelimit-remaining-requests",
	RATELIMIT_LIMIT_TOKENS: "x-ratelimit-limit-tokens",
	RATELIMIT_REMAINING_TOKENS: "x-ratelimit-remaining-tokens",
} as const;

export const MEDIA_TYPE = {
	JSON: "application/json",
	EVENT_STREAM: "text/event-stream",
	NDJSON: "application/x-ndjson",
	PROMETHEUS: "text/plain; version=0.0.4; charset=utf-8",
} as const;

export const RESOURCE = {
	KEY: "key",
	REQUEST: "request",
	EVAL_RUN: "eval_run",
	PROMPT: "prompt",
	ROUTE: "route",
} as const;

export const HEALTH_STATUS = {
	OK: "ok",
	DEGRADED: "degraded",
} as const;
export type THealthStatus = (typeof HEALTH_STATUS)[keyof typeof HEALTH_STATUS];

export const UPSTREAM_MODE = {
	SIMULATOR: "simulator",
	LIVE: "live",
} as const;
export type TUpstreamMode = (typeof UPSTREAM_MODE)[keyof typeof UPSTREAM_MODE];
