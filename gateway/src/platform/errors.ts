import { ERROR_CODE, type TErrorCode } from "@lge/contracts";
import type { ContentfulStatusCode } from "hono/utils/http-status";
import { ERROR_MESSAGE } from "../messages/errors/message";

export const ERROR_STATUS = {
	[ERROR_CODE.VALIDATION]: 422,
	[ERROR_CODE.UNSUPPORTED_PARAMETER]: 422,
	[ERROR_CODE.INVALID_API_KEY]: 401,
	[ERROR_CODE.KEY_REVOKED]: 403,
	[ERROR_CODE.MODEL_NOT_ALLOWED]: 403,
	[ERROR_CODE.UNKNOWN_MODEL]: 404,
	[ERROR_CODE.RATE_LIMITED]: 429,
	[ERROR_CODE.REQUEST_TOO_LARGE]: 413,
	[ERROR_CODE.BUDGET_EXCEEDED]: 402,
	[ERROR_CODE.PII_BLOCKED]: 422,
	[ERROR_CODE.UPSTREAM_REJECTED]: 400,
	[ERROR_CODE.PROVIDERS_UNAVAILABLE]: 503,
	[ERROR_CODE.DEADLINE_EXCEEDED]: 504,
	[ERROR_CODE.STREAM_INTERRUPTED]: 502,
	[ERROR_CODE.UNAUTHORIZED]: 401,
	[ERROR_CODE.NOT_FOUND]: 404,
	[ERROR_CODE.PROMPT_NOT_FOUND]: 404,
	[ERROR_CODE.PROMPT_VARIABLE_MISSING]: 422,
	[ERROR_CODE.MODEL_NOT_PRICED]: 500,
	[ERROR_CODE.INTERNAL]: 500,
} as const satisfies Record<TErrorCode, ContentfulStatusCode>;

export type TErrorHeaders = Readonly<Record<string, string>>;

export class EGatewayError extends Error {
	readonly code: TErrorCode;
	readonly details: unknown;
	readonly headers: TErrorHeaders;

	constructor(code: TErrorCode, details: unknown = null, headers: TErrorHeaders = {}) {
		super(code);
		this.name = new.target.name;
		this.code = code;
		this.details = details;
		this.headers = headers;
	}
}

export type TErrorBody = {
	error: {
		code: TErrorCode;
		message: string;
		details: unknown;
		request_id: string;
	};
};

export type TFieldIssue = {
	loc: ReadonlyArray<string | number>;
	msg: string;
};

export const gatewayError = (
	code: TErrorCode,
	details: unknown = null,
	headers: TErrorHeaders = {},
): EGatewayError => new EGatewayError(code, details, headers);

export const isGatewayError = (value: unknown): value is EGatewayError => value instanceof EGatewayError;

export const statusOf = (code: TErrorCode): ContentfulStatusCode => ERROR_STATUS[code];

export const errorBody = (code: TErrorCode, requestId: string, details: unknown = null): TErrorBody => ({
	error: {
		code,
		message: ERROR_MESSAGE[code],
		details,
		request_id: requestId,
	},
});
