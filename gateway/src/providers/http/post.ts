import { ATTEMPT_OUTCOME, HEADER, MEDIA_TYPE } from "@lge/contracts";
import type { z } from "zod";
import { outcomeFromStatus, parseRetryAfterMs, providerError, toProviderError } from "../provider-error";

export type TFetch = (url: string, init: RequestInit) => Promise<Response>;

export type TPostRequest = {
	fetch: TFetch;
	url: string;
	headers: Readonly<Record<string, string>>;
	body: unknown;
	signal: AbortSignal;
	now: () => number;
};

const POST = "POST";

export const postJson = async (request: TPostRequest): Promise<Response> => {
	const response = await request
		.fetch(request.url, {
			method: POST,
			headers: { ...request.headers, [HEADER.CONTENT_TYPE]: MEDIA_TYPE.JSON },
			body: JSON.stringify(request.body),
			signal: request.signal,
		})
		.catch((error: unknown): never => {
			throw toProviderError(error, request.signal);
		});
	if (!response.ok) {
		await response.body?.cancel().catch((): undefined => undefined);
		throw providerError(
			outcomeFromStatus(response.status),
			response.status,
			parseRetryAfterMs(response.headers.get(HEADER.RETRY_AFTER), request.now()),
		);
	}
	return response;
};

export const readJson = async <T>(
	response: Response,
	schema: z.ZodType<T>,
	signal: AbortSignal,
): Promise<T> => {
	const body: unknown = await response.json().catch((error: unknown): never => {
		throw signal.aborted ? toProviderError(error, signal) : providerError(ATTEMPT_OUTCOME.INVALID_RESPONSE);
	});
	const parsed = schema.safeParse(body);
	if (!parsed.success) {
		throw providerError(ATTEMPT_OUTCOME.INVALID_RESPONSE, response.status);
	}
	return parsed.data;
};

const tryParseJson = (text: string): unknown => {
	try {
		return JSON.parse(text);
	} catch {
		return undefined;
	}
};

export const parseJsonText = <T>(text: string, schema: z.ZodType<T>): T => {
	const parsed = schema.safeParse(tryParseJson(text));
	if (!parsed.success) {
		throw providerError(ATTEMPT_OUTCOME.INVALID_RESPONSE);
	}
	return parsed.data;
};

export const responseBody = (response: Response): ReadableStream<Uint8Array> => {
	if (response.body === null) {
		throw providerError(ATTEMPT_OUTCOME.INVALID_RESPONSE, response.status);
	}
	return response.body;
};

export const guardStream = async function* <T>(
	source: AsyncIterable<T>,
	signal: AbortSignal,
): AsyncGenerator<T> {
	try {
		yield* source;
	} catch (error) {
		throw toProviderError(error, signal);
	}
};
