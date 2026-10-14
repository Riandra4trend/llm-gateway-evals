import {
	ATTEMPT_OUTCOME,
	ERROR_CODE,
	PROVIDER_KIND,
	REQUEST_STATUS,
	SPAN_STATUS,
	type TErrorCode,
	type TProviderKind,
	type TRequestStatus,
	type TSpanStatus,
} from "@lge/contracts";
import { A } from "@mobily/ts-belt";
import { match } from "ts-pattern";
import type { TGatewayServices } from "../bootstrap/services";
import { GEN_AI_OPERATION, SPAN_ATTR, SPAN_NAME } from "../observability/span-names";
import { type EGatewayError, gatewayError, isGatewayError, statusOf } from "../platform/errors";
import type { TAttemptRecord } from "../routing/router";
import type { TCallResult, TChatContext } from "./chat-types";

const GEN_AI_PROVIDER: Record<TProviderKind, string> = {
	[PROVIDER_KIND.OPENAI]: "openai",
	[PROVIDER_KIND.ANTHROPIC]: "anthropic",
	[PROVIDER_KIND.GEMINI]: "gcp.gemini",
	[PROVIDER_KIND.OLLAMA]: "ollama",
	[PROVIDER_KIND.FAKE]: "fake",
};

export const statusForCode = (code: TErrorCode): TRequestStatus =>
	match(code)
		.with(ERROR_CODE.PII_BLOCKED, () => REQUEST_STATUS.BLOCKED)
		.with(ERROR_CODE.RATE_LIMITED, ERROR_CODE.REQUEST_TOO_LARGE, () => REQUEST_STATUS.RATE_LIMITED)
		.with(ERROR_CODE.BUDGET_EXCEEDED, () => REQUEST_STATUS.BUDGET_EXCEEDED)
		.with(ERROR_CODE.STREAM_INTERRUPTED, () => REQUEST_STATUS.STREAM_ERROR)
		.with(
			ERROR_CODE.PROVIDERS_UNAVAILABLE,
			ERROR_CODE.DEADLINE_EXCEEDED,
			ERROR_CODE.MODEL_NOT_PRICED,
			ERROR_CODE.INTERNAL,
			() => REQUEST_STATUS.FAILED,
		)
		.otherwise(() => REQUEST_STATUS.REJECTED);

export const failureResult = (error: unknown, attempts: ReadonlyArray<TAttemptRecord>): TCallResult => {
	const gateway: EGatewayError = isGatewayError(error)
		? error
		: gatewayError(ERROR_CODE.PROVIDERS_UNAVAILABLE);
	const clientClosed = !isGatewayError(error);
	return {
		status: clientClosed ? REQUEST_STATUS.CLIENT_CLOSED : statusForCode(gateway.code),
		httpStatus: statusOf(gateway.code),
		errorCode: clientClosed ? null : gateway.code,
		error: gateway,
		target: null,
		usage: null,
		usageEstimated: false,
		attempts,
		guardedResponse: "",
		finishReason: null,
		ttftMs: null,
		cacheHit: false,
	};
};

const spanStatusOf = (attempt: TAttemptRecord): TSpanStatus =>
	match(attempt.outcome)
		.with(ATTEMPT_OUTCOME.OK, () => SPAN_STATUS.OK)
		.with(ATTEMPT_OUTCOME.CIRCUIT_OPEN, () => SPAN_STATUS.UNSET)
		.otherwise(() => SPAN_STATUS.ERROR);

export const recordAttemptSpans = (
	services: TGatewayServices,
	context: TChatContext,
	parentSpanId: string,
	attempts: ReadonlyArray<TAttemptRecord>,
): ReadonlyArray<string> =>
	A.map(attempts, (attempt) => {
		const kind = services.providerConfigs.get(attempt.providerId)?.kind ?? PROVIDER_KIND.FAKE;
		return context.trace.record({
			name: SPAN_NAME.CHAT_PREFIX + attempt.model,
			parentSpanId,
			startMs: attempt.startedAt,
			endMs: attempt.endedAt,
			status: spanStatusOf(attempt),
			attributes: {
				[SPAN_ATTR.OPERATION]: GEN_AI_OPERATION.CHAT,
				[SPAN_ATTR.PROVIDER]: GEN_AI_PROVIDER[kind],
				[SPAN_ATTR.PROVIDER_ID]: attempt.providerId,
				[SPAN_ATTR.REQUEST_MODEL]: attempt.model,
				[SPAN_ATTR.ATTEMPT]: attempt.attempt,
				[SPAN_ATTR.OUTCOME]: attempt.outcome,
				...(attempt.status === null ? {} : { [SPAN_ATTR.HTTP_STATUS]: attempt.status }),
				...(attempt.outcome === ATTEMPT_OUTCOME.OK ? {} : { [SPAN_ATTR.ERROR_TYPE]: attempt.outcome }),
			},
		});
	});
