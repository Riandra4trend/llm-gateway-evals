import { REQUEST_STATUS, SPAN_STATUS } from "@lge/contracts";
import type { TGatewayServices } from "../bootstrap/services";
import type { TCachedCompletion } from "../cache/response-cache";
import { SPAN_NAME } from "../observability/span-names";
import { estimateTextTokens } from "../policy/token-estimate";
import type { TProviderCall } from "../providers/provider-types";
import { createDeadline } from "../routing/deadline";
import type { TAttemptRecord } from "../routing/router";
import { failureResult, recordAttemptSpans } from "./call-outcome";
import type { TCallResult, TChatContext, TPrepared } from "./chat-types";

export const providerCall = (prepared: TPrepared, model: string, signal: AbortSignal): TProviderCall => ({
	model,
	messages: prepared.messages,
	maxTokens: prepared.params.maxTokens,
	temperature: prepared.params.temperature,
	topP: prepared.params.topP,
	stop: prepared.params.stop,
	seed: prepared.params.seed,
	jsonMode: prepared.params.jsonMode,
	signal,
});

export const cachedResult = (cached: TCachedCompletion): TCallResult => ({
	status: REQUEST_STATUS.CACHED,
	httpStatus: 200,
	errorCode: null,
	error: null,
	target: { providerId: cached.providerId, model: cached.model },
	usage: { inputTokens: cached.inputTokens, outputTokens: cached.outputTokens },
	usageEstimated: false,
	attempts: [],
	guardedResponse: cached.text,
	finishReason: cached.finishReason,
	ttftMs: null,
	cacheHit: true,
});

export const runComplete = async (
	services: TGatewayServices,
	context: TChatContext,
	prepared: TPrepared,
): Promise<TCallResult> => {
	if (prepared.cached !== null) {
		return cachedResult(prepared.cached);
	}
	const deadline = createDeadline(services.clock, prepared.deadlineMs, context.clientSignal);
	const span = context.trace.start(SPAN_NAME.ROUTE, context.trace.root.spanId);
	const attempts: Array<TAttemptRecord> = [];
	try {
		const routed = await services.router.route({
			chain: prepared.chain,
			deadline,
			fallback: prepared.fallback,
			timeoutOf: (runtime) => runtime.timeoutMs,
			run: (attempt) =>
				attempt.runtime.adapter.complete(providerCall(prepared, attempt.target.model, attempt.signal)),
			onAttempt: (record) => attempts.push(record),
		});
		routed.detachDeadline();
		span.end();
		recordAttemptSpans(services, context, span.spanId, attempts);
		return {
			status: REQUEST_STATUS.OK,
			httpStatus: 200,
			errorCode: null,
			error: null,
			target: routed.target,
			usage: routed.value.usage ?? {
				inputTokens: prepared.inputEstimate,
				outputTokens: estimateTextTokens(routed.value.text),
			},
			usageEstimated: routed.value.usage === null,
			attempts,
			guardedResponse: routed.value.text,
			finishReason: routed.value.finishReason,
			ttftMs: null,
			cacheHit: false,
		};
	} catch (error) {
		span.end(SPAN_STATUS.ERROR);
		recordAttemptSpans(services, context, span.spanId, attempts);
		return failureResult(error, attempts);
	} finally {
		deadline.dispose();
	}
};
