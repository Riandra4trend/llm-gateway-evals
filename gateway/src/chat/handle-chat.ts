import { FINISH_REASON, HEADER, type TChatCompletionRequest } from "@lge/contracts";
import { A, G } from "@mobily/ts-belt";
import type { Context } from "hono";
import type { TGatewayServices } from "../bootstrap/services";
import { CONTEXT_VAR, type TAppEnv } from "../http/app-env";
import { bearerToken, readJsonBody } from "../http/middleware";
import type { TKeyRecord } from "../metering/key-repo";
import { SPAN_NAME } from "../observability/span-names";
import { createTrace } from "../observability/tracer";
import { restoreText } from "../pii/restore";
import { isGatewayError } from "../platform/errors";
import { failureResult } from "./call-outcome";
import { parseChatRequest } from "./chat-input";
import type { TChatContext, TPartial } from "./chat-types";
import { completionBody, completionMeta } from "./chunks";
import { finishCall } from "./finish-call";
import { prepareCall } from "./prepare-call";
import { applyHeaders, responseHeaders } from "./response-headers";
import { runComplete } from "./run-complete";
import { runStream } from "./run-stream";

const UNKNOWN_ALIAS = "-";
const MAX_ALIAS_LENGTH = 64;

export const chatContext = (
	c: Context<TAppEnv>,
	services: TGatewayServices,
	key: TKeyRecord,
): TChatContext => ({
	requestId: c.get(CONTEXT_VAR.REQUEST_ID),
	startedAt: c.get(CONTEXT_VAR.STARTED_AT),
	key,
	trace: createTrace(services.clock, SPAN_NAME.REQUEST, c.req.header(HEADER.TRACEPARENT)),
	logger: c.get(CONTEXT_VAR.LOGGER).child({ key_id: key.id }),
	clientSignal: c.req.raw.signal,
	cacheControl: c.req.header(HEADER.CACHE_CONTROL),
	fallbackControl: c.req.header(HEADER.FALLBACK_CONTROL),
	timeoutHeader: c.req.header(HEADER.TIMEOUT),
});

const aliasOf = (body: unknown): string => {
	const model = G.isObject(body) ? (body as Record<string, unknown>).model : undefined;
	return G.isString(model) && model !== "" ? model.slice(0, MAX_ALIAS_LENGTH) : UNKNOWN_ALIAS;
};

const rejectEarly = (
	services: TGatewayServices,
	context: TChatContext,
	body: unknown,
	error: unknown,
): never => {
	if (isGatewayError(error)) {
		const partial: TPartial = { aliasName: aliasOf(body), stream: false, guard: null, reservedTokens: 0 };
		finishCall(services, context, partial, failureResult(error, []));
	}
	throw error;
};

const parseOrReject = (
	services: TGatewayServices,
	context: TChatContext,
	body: unknown,
): TChatCompletionRequest => {
	try {
		return parseChatRequest(body);
	} catch (error) {
		return rejectEarly(services, context, body, error);
	}
};

export const executeChat = async (
	c: Context<TAppEnv>,
	services: TGatewayServices,
	context: TChatContext,
	body: unknown,
): Promise<Response> => {
	const request = parseOrReject(services, context, body);
	const preparation = await prepareCall(services, context, request);
	if (!preparation.ok) {
		finishCall(services, context, preparation.partial, failureResult(preparation.error, []));
		throw preparation.error;
	}
	const prepared = preparation.prepared;
	if (request.stream) {
		return runStream(c, services, context, prepared);
	}
	const result = await runComplete(services, context, prepared);
	const cost = finishCall(services, context, prepared, result);
	if (result.error !== null) {
		throw result.error;
	}
	applyHeaders(c, responseHeaders(context, prepared, result.target, A.length(result.attempts), cost));
	return c.json(
		completionBody(
			completionMeta(context.requestId, services.clock.now(), result.target?.model ?? request.model),
			restoreText(result.guardedResponse, prepared.guard.vault),
			result.finishReason ?? FINISH_REASON.STOP,
			result.usage,
		),
	);
};

export const handleChat = async (c: Context<TAppEnv>, services: TGatewayServices): Promise<Response> => {
	const key = services.keys.authenticate(bearerToken(c.req.header(HEADER.AUTHORIZATION)));
	const context = chatContext(c, services, key);
	const body = await readJsonBody(c).catch((error: unknown): never =>
		rejectEarly(services, context, null, error),
	);
	return executeChat(c, services, context, body);
};
