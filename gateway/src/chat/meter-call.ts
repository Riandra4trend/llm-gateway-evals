import { MICRO_PER_RUPIAH, REQUEST_STATUS, SPAN_STATUS } from "@lge/contracts";
import { A } from "@mobily/ts-belt";
import { match } from "ts-pattern";
import type { TGatewayServices } from "../bootstrap/services";
import { PREVIEW_LIMIT } from "../metering/request-record";
import { SPAN_ATTR } from "../observability/span-names";
import type { TGuardOutcome } from "../pii/guard";
import { LOG_EVENT } from "../platform/log-events";
import type { TProviderMessage } from "../providers/provider-types";
import type { TCallResult, TChatContext, TPartial } from "./chat-types";

const ROLE_SEPARATOR = ": ";
const LINE_BREAK = "\n";
const PREVIEW_HEAD = 600;
const PREVIEW_GAP = "\n...\n";

export const truncate = (text: string): string =>
	text.length > PREVIEW_LIMIT
		? text.slice(0, PREVIEW_HEAD) +
			PREVIEW_GAP +
			text.slice(text.length - (PREVIEW_LIMIT - PREVIEW_HEAD - PREVIEW_GAP.length))
		: text;

export const promptPreview = (guard: TGuardOutcome<TProviderMessage> | null): string =>
	guard === null
		? ""
		: truncate(
				A.join(
					A.map(guard.messages, (message) => message.role + ROLE_SEPARATOR + message.content),
					LINE_BREAK,
				),
			);

const hadFallback = (result: TCallResult): boolean =>
	A.length(A.filter(result.attempts, (attempt) => attempt.providerId !== result.attempts[0]?.providerId)) > 0;

export const meterCall = (
	services: TGatewayServices,
	context: TChatContext,
	call: TPartial,
	result: TCallResult,
	costMicro: number,
	now: number,
): void => {
	const latencyMs = now - context.startedAt;
	const usage = result.usage;
	const piiCounts = call.guard?.counts ?? {};
	services.metrics.requestFinished(call.aliasName, result.status, call.stream, latencyMs);
	if (result.ttftMs !== null && result.target !== null) {
		services.metrics.firstToken(result.target.providerId, result.ttftMs);
	}
	if (!result.cacheHit && usage !== null && result.target !== null) {
		services.metrics.tokens(
			result.target.providerId,
			result.target.model,
			usage.inputTokens,
			usage.outputTokens,
		);
		services.metrics.cost(context.key.team, result.target.providerId, costMicro / MICRO_PER_RUPIAH);
	}
	services.requests.insert({
		id: context.requestId,
		ts: context.startedAt,
		keyId: context.key.id,
		alias: call.aliasName,
		providerId: result.target?.providerId ?? null,
		model: result.target?.model ?? null,
		stream: call.stream,
		status: result.status,
		httpStatus: result.httpStatus,
		errorCode: result.errorCode,
		cacheHit: result.cacheHit,
		inputTokens: usage?.inputTokens ?? 0,
		outputTokens: usage?.outputTokens ?? 0,
		usageEstimated: result.usageEstimated,
		costMicroIdr: costMicro,
		latencyMs,
		ttftMs: result.ttftMs,
		attempts: A.length(result.attempts),
		fallback: hadFallback(result),
		piiMode: context.key.piiMode,
		piiCounts,
		promptPreview: promptPreview(call.guard),
		responsePreview: truncate(result.guardedResponse),
		traceId: context.trace.traceId,
	});
	context.trace.root.setAttributes({
		[SPAN_ATTR.REQUEST_ID]: context.requestId,
		[SPAN_ATTR.KEY_ID]: context.key.id,
		[SPAN_ATTR.TEAM]: context.key.team,
		[SPAN_ATTR.ALIAS]: call.aliasName,
		[SPAN_ATTR.STREAM]: call.stream,
		[SPAN_ATTR.HTTP_STATUS]: result.httpStatus,
		[SPAN_ATTR.INPUT_TOKENS]: usage?.inputTokens ?? 0,
		[SPAN_ATTR.OUTPUT_TOKENS]: usage?.outputTokens ?? 0,
		[SPAN_ATTR.COST_MICRO_IDR]: costMicro,
		[SPAN_ATTR.USAGE_ESTIMATED]: result.usageEstimated,
		...(result.ttftMs === null ? {} : { [SPAN_ATTR.TTFT_MS]: result.ttftMs }),
		...(result.target === null ? {} : { [SPAN_ATTR.RESPONSE_MODEL]: result.target.model }),
		...(result.finishReason === null ? {} : { [SPAN_ATTR.FINISH_REASON]: result.finishReason }),
		...(result.errorCode === null ? {} : { [SPAN_ATTR.ERROR_TYPE]: result.errorCode }),
	});
	context.trace.root.end(result.httpStatus < 400 ? SPAN_STATUS.OK : SPAN_STATUS.ERROR);
	services.spans.insertMany(context.trace.spans());
	const fields = {
		status: result.status,
		http_status: result.httpStatus,
		error_code: result.errorCode,
		alias: call.aliasName,
		provider: result.target?.providerId ?? null,
		model: result.target?.model ?? null,
		stream: call.stream,
		latency_ms: latencyMs,
		ttft_ms: result.ttftMs,
		input_tokens: usage?.inputTokens ?? 0,
		output_tokens: usage?.outputTokens ?? 0,
		cost_micro_idr: costMicro,
		attempts: A.length(result.attempts),
		cache_hit: result.cacheHit,
		pii_counts: piiCounts,
	};
	match(result.status)
		.with(REQUEST_STATUS.OK, REQUEST_STATUS.CACHED, () =>
			context.logger.info(LOG_EVENT.CHAT_COMPLETED, fields),
		)
		.with(REQUEST_STATUS.FAILED, REQUEST_STATUS.STREAM_ERROR, REQUEST_STATUS.CLIENT_CLOSED, () =>
			context.logger.warn(LOG_EVENT.CHAT_FAILED, fields),
		)
		.otherwise(() => context.logger.info(LOG_EVENT.CHAT_REJECTED, fields));
};
