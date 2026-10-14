export const SPAN_NAME = {
	REQUEST: "POST /v1/chat/completions",
	POLICY: "gateway.policy",
	GUARD: "gateway.pii_guard",
	CACHE: "gateway.cache",
	ROUTE: "gateway.route",
	STREAM: "gateway.stream",
	SETTLE: "gateway.settle",
	CHAT_PREFIX: "chat ",
} as const;

export const SPAN_ATTR = {
	OPERATION: "gen_ai.operation.name",
	PROVIDER: "gen_ai.provider.name",
	REQUEST_MODEL: "gen_ai.request.model",
	RESPONSE_MODEL: "gen_ai.response.model",
	MAX_TOKENS: "gen_ai.request.max_tokens",
	TEMPERATURE: "gen_ai.request.temperature",
	INPUT_TOKENS: "gen_ai.usage.input_tokens",
	OUTPUT_TOKENS: "gen_ai.usage.output_tokens",
	FINISH_REASON: "gen_ai.response.finish_reasons",
	ERROR_TYPE: "error.type",
	HTTP_STATUS: "http.response.status_code",
	ATTEMPT: "gateway.attempt",
	OUTCOME: "gateway.outcome",
	PROVIDER_ID: "gateway.provider.id",
	ALIAS: "gateway.alias",
	CACHE: "gateway.cache",
	PII_FINDINGS: "gateway.pii.findings",
	PII_MODE: "gateway.pii.mode",
	KEY_ID: "gateway.key.id",
	TEAM: "gateway.team",
	TTFT_MS: "gateway.ttft_ms",
	COST_MICRO_IDR: "gateway.cost_micro_idr",
	RESERVED_MICRO_IDR: "gateway.reserved_micro_idr",
	STREAM: "gateway.stream",
	REQUEST_ID: "gateway.request_id",
	USAGE_ESTIMATED: "gateway.usage_estimated",
} as const;

export const GEN_AI_OPERATION = {
	CHAT: "chat",
} as const;
