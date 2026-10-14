import {
	ATTEMPT_OUTCOME,
	BREAKER_STATE,
	CHAT_ROLE,
	GATE_REASON,
	GATE_VERDICT,
	GRADER_KIND,
	KEY_STATUS,
	PII_CONFIDENCE,
	PII_KIND,
	PII_MODE,
	PII_REASON,
	PROVIDER_KIND,
	PROVIDER_TRUST,
	REQUEST_STATUS,
	type TAttemptOutcome,
	type TBreakerState,
	type TChatRole,
	type TGateReason,
	type TGateVerdict,
	type TGraderKind,
	type TKeyStatus,
	type TPiiConfidence,
	type TPiiKind,
	type TPiiMode,
	type TPiiReason,
	type TProviderKind,
	type TProviderTrust,
	type TRequestStatus,
} from "@lge/contracts";

export const REQUEST_STATUS_LABEL = {
	[REQUEST_STATUS.OK]: "Served",
	[REQUEST_STATUS.CACHED]: "Cached",
	[REQUEST_STATUS.BLOCKED]: "Blocked by PII guard",
	[REQUEST_STATUS.RATE_LIMITED]: "Rate limited",
	[REQUEST_STATUS.BUDGET_EXCEEDED]: "Over budget",
	[REQUEST_STATUS.REJECTED]: "Rejected",
	[REQUEST_STATUS.FAILED]: "Failed",
	[REQUEST_STATUS.STREAM_ERROR]: "Stream cut",
	[REQUEST_STATUS.CLIENT_CLOSED]: "Client left",
} as const satisfies Record<TRequestStatus, string>;

export const PII_KIND_LABEL = {
	[PII_KIND.NIK]: "NIK",
	[PII_KIND.NPWP]: "NPWP",
	[PII_KIND.PHONE]: "Phone",
	[PII_KIND.EMAIL]: "Email",
	[PII_KIND.CARD]: "Card",
	[PII_KIND.BANK_ACCOUNT]: "Bank account",
} as const satisfies Record<TPiiKind, string>;

export const PII_MODE_LABEL = {
	[PII_MODE.BLOCK]: "Block",
	[PII_MODE.REDACT]: "Redact",
	[PII_MODE.TOKENISE]: "Tokenise",
} as const satisfies Record<TPiiMode, string>;

export const PII_MODE_HINT = {
	[PII_MODE.BLOCK]: "Refuse requests that contain personal data",
	[PII_MODE.REDACT]: "Replace personal data with a type label before it leaves",
	[PII_MODE.TOKENISE]: "Swap personal data for placeholders and restore them in the answer",
} as const satisfies Record<TPiiMode, string>;

export const PII_CONFIDENCE_LABEL = {
	[PII_CONFIDENCE.HIGH]: "High",
	[PII_CONFIDENCE.MEDIUM]: "Medium",
} as const satisfies Record<TPiiConfidence, string>;

export const PII_REASON_LABEL = {
	[PII_REASON.NIK_STRUCTURE]: "Valid NIK structure",
	[PII_REASON.NIK_KEYWORD]: "NIK structure after a NIK or KTP keyword",
	[PII_REASON.NPWP_FORMAT]: "NPWP format",
	[PII_REASON.NPWP_KEYWORD]: "Digits after an NPWP keyword",
	[PII_REASON.PHONE_FORMAT]: "Indonesian phone format",
	[PII_REASON.EMAIL_FORMAT]: "Email format",
	[PII_REASON.CARD_LUHN]: "Passes Luhn with a known card prefix",
	[PII_REASON.CARD_KEYWORD]: "Passes Luhn after a card keyword",
	[PII_REASON.BANK_KEYWORD]: "Digits after a bank account keyword",
} as const satisfies Record<TPiiReason, string>;

export const BREAKER_LABEL = {
	[BREAKER_STATE.CLOSED]: "Healthy",
	[BREAKER_STATE.HALF_OPEN]: "Probing",
	[BREAKER_STATE.OPEN]: "Circuit open",
} as const satisfies Record<TBreakerState, string>;

export const TRUST_LABEL = {
	[PROVIDER_TRUST.EXTERNAL]: "Hosted",
	[PROVIDER_TRUST.LOCAL]: "On-premises",
} as const satisfies Record<TProviderTrust, string>;

export const PROVIDER_KIND_LABEL = {
	[PROVIDER_KIND.OPENAI]: "OpenAI Chat Completions",
	[PROVIDER_KIND.ANTHROPIC]: "Anthropic Messages",
	[PROVIDER_KIND.GEMINI]: "Gemini generateContent",
	[PROVIDER_KIND.OLLAMA]: "Ollama chat",
	[PROVIDER_KIND.FAKE]: "Scripted test double",
} as const satisfies Record<TProviderKind, string>;

export const KEY_STATUS_LABEL = {
	[KEY_STATUS.ACTIVE]: "Active",
	[KEY_STATUS.REVOKED]: "Revoked",
} as const satisfies Record<TKeyStatus, string>;

export const OUTCOME_LABEL = {
	[ATTEMPT_OUTCOME.OK]: "Answered",
	[ATTEMPT_OUTCOME.TIMEOUT]: "Timed out",
	[ATTEMPT_OUTCOME.SERVER_ERROR]: "Server error",
	[ATTEMPT_OUTCOME.RATE_LIMITED]: "Rate limited",
	[ATTEMPT_OUTCOME.OVERLOADED]: "Overloaded",
	[ATTEMPT_OUTCOME.NETWORK]: "Network error",
	[ATTEMPT_OUTCOME.AUTH]: "Provider auth failed",
	[ATTEMPT_OUTCOME.BAD_REQUEST]: "Rejected as invalid",
	[ATTEMPT_OUTCOME.INVALID_RESPONSE]: "Invalid response",
	[ATTEMPT_OUTCOME.CIRCUIT_OPEN]: "Skipped, circuit open",
	[ATTEMPT_OUTCOME.STALLED]: "Stalled mid-stream",
	[ATTEMPT_OUTCOME.ABORTED]: "Aborted",
} as const satisfies Record<TAttemptOutcome, string>;

export const CHAT_ROLE_LABEL = {
	[CHAT_ROLE.SYSTEM]: "System",
	[CHAT_ROLE.DEVELOPER]: "Developer",
	[CHAT_ROLE.USER]: "User",
	[CHAT_ROLE.ASSISTANT]: "Assistant",
} as const satisfies Record<TChatRole, string>;

export const VERDICT_LABEL = {
	[GATE_VERDICT.PASS]: "Pass",
	[GATE_VERDICT.FAIL]: "Fail",
} as const satisfies Record<TGateVerdict, string>;

export const GATE_REASON_LABEL = {
	[GATE_REASON.NON_INFERIOR]: "Not worse than the baseline beyond the margin",
	[GATE_REASON.REGRESSION]: "Worse than the baseline beyond the margin",
	[GATE_REASON.INCONCLUSIVE]: "Cannot show it stays within the margin",
	[GATE_REASON.TOO_FEW_CASES]: "Too few cases to decide",
} as const satisfies Record<TGateReason, string>;

export const GRADER_LABEL = {
	[GRADER_KIND.EXACT]: "Exact match",
	[GRADER_KIND.REGEX]: "Pattern",
	[GRADER_KIND.JSON_SCHEMA]: "JSON schema",
	[GRADER_KIND.CITATION]: "Citations",
	[GRADER_KIND.LLM_JUDGE]: "LLM judge",
} as const satisfies Record<TGraderKind, string>;
