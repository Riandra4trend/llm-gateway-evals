export const REQUEST_STATUS = {
	OK: "ok",
	CACHED: "cached",
	BLOCKED: "blocked",
	RATE_LIMITED: "rate_limited",
	BUDGET_EXCEEDED: "budget_exceeded",
	REJECTED: "rejected",
	FAILED: "failed",
	STREAM_ERROR: "stream_error",
	CLIENT_CLOSED: "client_closed",
} as const;
export type TRequestStatus = (typeof REQUEST_STATUS)[keyof typeof REQUEST_STATUS];

export const KEY_STATUS = {
	ACTIVE: "active",
	REVOKED: "revoked",
} as const;
export type TKeyStatus = (typeof KEY_STATUS)[keyof typeof KEY_STATUS];

export const CACHE_RESULT = {
	HIT: "hit",
	MISS: "miss",
	BYPASS: "bypass",
} as const;
export type TCacheResult = (typeof CACHE_RESULT)[keyof typeof CACHE_RESULT];

export const RATE_LIMIT_KIND = {
	REQUESTS: "requests",
	TOKENS: "tokens",
} as const;
export type TRateLimitKind = (typeof RATE_LIMIT_KIND)[keyof typeof RATE_LIMIT_KIND];

export const SPAN_STATUS = {
	OK: "ok",
	ERROR: "error",
	UNSET: "unset",
} as const;
export type TSpanStatus = (typeof SPAN_STATUS)[keyof typeof SPAN_STATUS];

export const OVERVIEW_WINDOW = {
	DAY: "24h",
	WEEK: "7d",
} as const;
export type TOverviewWindow = (typeof OVERVIEW_WINDOW)[keyof typeof OVERVIEW_WINDOW];

export const PROMPT_LABEL = {
	PRODUCTION: "production",
	STAGING: "staging",
} as const;

export const PII_FILTER = {
	ANY: "any",
} as const;

export const CACHE_DIRECTIVE = {
	NO_STORE: "no-store",
} as const;

export const FALLBACK_DIRECTIVE = {
	OFF: "off",
} as const;
