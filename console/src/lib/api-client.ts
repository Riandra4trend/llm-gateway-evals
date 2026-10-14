import { ERROR_CODE, errorEnvelopeSchema, fieldIssueSchema, HEADER, MEDIA_TYPE } from "@lge/contracts";
import { A } from "@mobily/ts-belt";
import { match } from "ts-pattern";
import type { z } from "zod";
import { ERROR_MESSAGE, ERROR_UI_CODE } from "../messages/errors/message";
import { CONSOLE_LOG_EVENT, logEvent } from "./logger";
import { readSessionToken } from "./storage";

const BEARER = "Bearer ";
const UNAUTHORIZED_STATUS = 401;

export class EApiError extends Error {
	readonly code: string;
	readonly status: number;
	readonly requestId: string | null;
	readonly details: unknown;

	constructor(code: string, status: number, requestId: string | null, details: unknown = null) {
		super(code);
		this.name = new.target.name;
		this.code = code;
		this.status = status;
		this.requestId = requestId;
		this.details = details;
	}
}

export type TApiResult<T> = {
	data: T;
	headers: Headers;
};

export const isUnauthorized = (error: unknown): boolean =>
	error instanceof EApiError && error.status === UNAUTHORIZED_STATUS;

export const errorCopy = (error: unknown): string =>
	match(error instanceof EApiError ? error.code : ERROR_UI_CODE.UNEXPECTED)
		.with(ERROR_UI_CODE.NETWORK, () => ERROR_MESSAGE.NETWORK)
		.with(ERROR_CODE.UNAUTHORIZED, () => ERROR_MESSAGE.UNAUTHORIZED)
		.with(ERROR_CODE.NOT_FOUND, ERROR_CODE.PROMPT_NOT_FOUND, () => ERROR_MESSAGE.NOT_FOUND)
		.with(ERROR_CODE.VALIDATION, () => ERROR_MESSAGE.VALIDATION)
		.with(ERROR_UI_CODE.PARSE, () => ERROR_MESSAGE.PARSE)
		.with(ERROR_CODE.INTERNAL, () => ERROR_MESSAGE.SERVER)
		.otherwise(() => ERROR_MESSAGE.UNEXPECTED);

const issueListSchema = fieldIssueSchema.array();

export const issueCodes = (error: unknown): ReadonlyArray<string> =>
	error instanceof EApiError
		? A.map(issueListSchema.safeParse(error.details).data ?? [], (issue) => issue.msg)
		: [];

const send = async (path: string, init: RequestInit): Promise<Response> => {
	try {
		return await fetch(path, {
			...init,
			headers: {
				[HEADER.AUTHORIZATION]: BEARER + (readSessionToken() ?? ""),
				[HEADER.CONTENT_TYPE]: MEDIA_TYPE.JSON,
				...(init.headers ?? {}),
			},
		});
	} catch {
		throw new EApiError(ERROR_UI_CODE.NETWORK, 0, null);
	}
};

export const apiFetch = async <T>(
	path: string,
	schema: z.ZodType<T>,
	init: RequestInit = {},
): Promise<TApiResult<T>> => {
	const response = await send(path, init);
	const body: unknown = await response.json().catch((): null => null);
	if (!response.ok) {
		const envelope = errorEnvelopeSchema.safeParse(body);
		const error = new EApiError(
			envelope.data?.error.code ?? String(response.status),
			response.status,
			envelope.data?.error.request_id ?? response.headers.get(HEADER.REQUEST_ID),
			envelope.data?.error.details ?? null,
		);
		logEvent(CONSOLE_LOG_EVENT.API_ERROR, {
			path,
			status: error.status,
			code: error.code,
			request_id: error.requestId,
		});
		throw error;
	}
	const parsed = schema.safeParse(body);
	if (!parsed.success) {
		logEvent(CONSOLE_LOG_EVENT.API_ERROR, { path, code: ERROR_UI_CODE.PARSE });
		throw new EApiError(ERROR_UI_CODE.PARSE, response.status, response.headers.get(HEADER.REQUEST_ID));
	}
	return { data: parsed.data, headers: response.headers };
};

export const apiGet = async <T>(path: string, schema: z.ZodType<T>): Promise<T> =>
	(await apiFetch(path, schema)).data;
