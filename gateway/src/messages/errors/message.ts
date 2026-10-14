import { ERROR_CODE, type TErrorCode } from "@lge/contracts";

export const ERROR_MESSAGE = {
	[ERROR_CODE.VALIDATION]: "The request is not valid. Each problem is listed in details.",
	[ERROR_CODE.UNSUPPORTED_PARAMETER]: "This gateway does not support one of the request parameters yet.",
	[ERROR_CODE.INVALID_API_KEY]: "The API key is missing or not recognised.",
	[ERROR_CODE.KEY_REVOKED]: "This API key has been revoked.",
	[ERROR_CODE.MODEL_NOT_ALLOWED]: "This API key may not call the requested model.",
	[ERROR_CODE.UNKNOWN_MODEL]: "The requested model alias does not exist.",
	[ERROR_CODE.RATE_LIMITED]: "The rate limit for this API key was reached. Retry after the time in details.",
	[ERROR_CODE.REQUEST_TOO_LARGE]: "The request needs more tokens than this API key may use in a minute.",
	[ERROR_CODE.BUDGET_EXCEEDED]: "The monthly budget of this API key would be exceeded by this request.",
	[ERROR_CODE.PII_BLOCKED]: "The request contains personal data that this API key may not send to a model.",
	[ERROR_CODE.UPSTREAM_REJECTED]: "The model provider rejected the request as invalid.",
	[ERROR_CODE.PROVIDERS_UNAVAILABLE]:
		"No model provider for this alias could answer. Every attempt is listed in details.",
	[ERROR_CODE.DEADLINE_EXCEEDED]: "The request deadline passed before a model provider answered.",
	[ERROR_CODE.STREAM_INTERRUPTED]: "The model provider stopped responding while the answer was streaming.",
	[ERROR_CODE.UNAUTHORIZED]: "The admin token is missing or wrong.",
	[ERROR_CODE.NOT_FOUND]: "The requested resource does not exist.",
	[ERROR_CODE.PROMPT_NOT_FOUND]: "The prompt, version or label does not exist.",
	[ERROR_CODE.PROMPT_VARIABLE_MISSING]: "The prompt needs variables that the request did not provide.",
	[ERROR_CODE.MODEL_NOT_PRICED]: "A model in this alias has no price, so the budget cannot be enforced.",
	[ERROR_CODE.INTERNAL]: "Something went wrong in the gateway. Quote the request id when reporting it.",
} as const satisfies Record<TErrorCode, string>;
