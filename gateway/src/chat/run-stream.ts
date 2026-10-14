import { ATTEMPT_OUTCOME, ERROR_CODE, REQUEST_STATUS, SPAN_STATUS } from "@lge/contracts";
import type { Context } from "hono";
import { streamSSE } from "hono/streaming";
import type { TGatewayServices } from "../bootstrap/services";
import type { TCachedCompletion } from "../cache/response-cache";
import type { TAppEnv } from "../http/app-env";
import { SPAN_NAME } from "../observability/span-names";
import { restoreText } from "../pii/restore";
import { gatewayError } from "../platform/errors";
import { LOG_EVENT } from "../platform/log-events";
import { providerError } from "../providers/provider-error";
import { createDeadline } from "../routing/deadline";
import type { TAttemptRecord, TRouteResult } from "../routing/router";
import { openStream, type TOpenedStream } from "../routing/stream-opener";
import { failureResult, recordAttemptSpans } from "./call-outcome";
import type { TCallResult, TChatContext, TPrepared } from "./chat-types";
import { completionMeta } from "./chunks";
import { finishCall } from "./finish-call";
import { applyHeaders, responseHeaders } from "./response-headers";
import { cachedResult, providerCall } from "./run-complete";
import { pumpStream } from "./stream-pump";
import { createStreamWriter } from "./stream-writer";

const replayCached = (
	c: Context<TAppEnv>,
	services: TGatewayServices,
	context: TChatContext,
	prepared: TPrepared,
	cached: TCachedCompletion,
): Response => {
	const result = cachedResult(cached);
	applyHeaders(c, responseHeaders(context, prepared, result.target, 0, 0));
	return streamSSE(c, async (sse): Promise<void> => {
		const writer = createStreamWriter(
			sse,
			completionMeta(context.requestId, services.clock.now(), cached.model),
		);
		await writer.role();
		await writer.delta(restoreText(cached.text, prepared.guard.vault));
		await writer.finish(cached.finishReason);
		if (prepared.request.stream_options?.include_usage === true) {
			await writer.usage(result.usage);
		}
		await writer.done();
		finishCall(services, context, prepared, result);
	});
};

const openFirstToken = async (
	services: TGatewayServices,
	context: TChatContext,
	prepared: TPrepared,
	attempts: Array<TAttemptRecord>,
): Promise<TRouteResult<TOpenedStream>> => {
	const deadline = createDeadline(services.clock, prepared.deadlineMs, context.clientSignal);
	const span = context.trace.start(SPAN_NAME.ROUTE, context.trace.root.spanId);
	try {
		const opened = await services.router.route({
			chain: prepared.chain,
			deadline,
			fallback: prepared.fallback,
			timeoutOf: (runtime) => runtime.firstTokenTimeoutMs,
			run: (attempt) =>
				openStream(attempt.runtime.adapter, providerCall(prepared, attempt.target.model, attempt.signal)),
			onAttempt: (record) => attempts.push(record),
		});
		opened.detachDeadline();
		span.end();
		recordAttemptSpans(services, context, span.spanId, attempts);
		return opened;
	} catch (error) {
		span.end(SPAN_STATUS.ERROR);
		recordAttemptSpans(services, context, span.spanId, attempts);
		const failed = failureResult(error, attempts);
		finishCall(services, context, prepared, failed);
		throw failed.error ?? gatewayError(ERROR_CODE.INTERNAL);
	} finally {
		deadline.dispose();
	}
};

export const runStream = async (
	c: Context<TAppEnv>,
	services: TGatewayServices,
	context: TChatContext,
	prepared: TPrepared,
): Promise<Response> => {
	if (prepared.cached !== null) {
		return replayCached(c, services, context, prepared, prepared.cached);
	}
	const attempts: Array<TAttemptRecord> = [];
	const opened = await openFirstToken(services, context, prepared, attempts);
	const ttftMs = services.clock.now() - context.startedAt;
	const onClientGone = (): void => opened.controller.abort(providerError(ATTEMPT_OUTCOME.ABORTED));
	context.clientSignal.addEventListener("abort", onClientGone, { once: true });
	applyHeaders(c, responseHeaders(context, prepared, opened.target, attempts.length, null));
	return streamSSE(c, async (sse): Promise<void> => {
		sse.onAbort(onClientGone);
		const span = context.trace.start(SPAN_NAME.STREAM, context.trace.root.spanId);
		const writer = createStreamWriter(
			sse,
			completionMeta(context.requestId, services.clock.now(), opened.target.model),
		);
		const result: TCallResult = await pumpStream(services, context, prepared, opened, writer, ttftMs).catch(
			(error: unknown): TCallResult => {
				context.logger.error(LOG_EVENT.HTTP_UNHANDLED_ERROR, { err: error });
				return failureResult(gatewayError(ERROR_CODE.INTERNAL), opened.attempts);
			},
		);
		span.end(result.status === REQUEST_STATUS.OK ? SPAN_STATUS.OK : SPAN_STATUS.ERROR);
		context.clientSignal.removeEventListener("abort", onClientGone);
		finishCall(services, context, prepared, result);
	});
};
