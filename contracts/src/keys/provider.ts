export const PROVIDER_KIND = {
	OPENAI: "openai",
	ANTHROPIC: "anthropic",
	GEMINI: "gemini",
	OLLAMA: "ollama",
	FAKE: "fake",
} as const;
export type TProviderKind = (typeof PROVIDER_KIND)[keyof typeof PROVIDER_KIND];

export const PROVIDER_TRUST = {
	EXTERNAL: "external",
	LOCAL: "local",
} as const;
export type TProviderTrust = (typeof PROVIDER_TRUST)[keyof typeof PROVIDER_TRUST];

export const BREAKER_STATE = {
	CLOSED: "closed",
	OPEN: "open",
	HALF_OPEN: "half_open",
} as const;
export type TBreakerState = (typeof BREAKER_STATE)[keyof typeof BREAKER_STATE];

export const ATTEMPT_OUTCOME = {
	OK: "ok",
	TIMEOUT: "timeout",
	SERVER_ERROR: "server_error",
	RATE_LIMITED: "rate_limited",
	OVERLOADED: "overloaded",
	NETWORK: "network",
	AUTH: "auth",
	BAD_REQUEST: "bad_request",
	INVALID_RESPONSE: "invalid_response",
	CIRCUIT_OPEN: "circuit_open",
	STALLED: "stalled",
	ABORTED: "aborted",
} as const;
export type TAttemptOutcome = (typeof ATTEMPT_OUTCOME)[keyof typeof ATTEMPT_OUTCOME];

export const CHAT_ROLE = {
	SYSTEM: "system",
	DEVELOPER: "developer",
	USER: "user",
	ASSISTANT: "assistant",
} as const;
export type TChatRole = (typeof CHAT_ROLE)[keyof typeof CHAT_ROLE];

export const FINISH_REASON = {
	STOP: "stop",
	LENGTH: "length",
	CONTENT_FILTER: "content_filter",
} as const;
export type TFinishReason = (typeof FINISH_REASON)[keyof typeof FINISH_REASON];

export const RESPONSE_FORMAT = {
	TEXT: "text",
	JSON_OBJECT: "json_object",
} as const;
export type TResponseFormat = (typeof RESPONSE_FORMAT)[keyof typeof RESPONSE_FORMAT];

export const CONTENT_PART = {
	TEXT: "text",
} as const;

export const OPENAI_OBJECT = {
	COMPLETION: "chat.completion",
	CHUNK: "chat.completion.chunk",
	LIST: "list",
	MODEL: "model",
} as const;
