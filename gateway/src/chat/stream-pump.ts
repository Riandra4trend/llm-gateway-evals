import {
	ATTEMPT_OUTCOME,
	ERROR_CODE,
	FINISH_REASON,
	REQUEST_STATUS,
	type TFinishReason,
} from "@lge/contracts";
import { match } from "ts-pattern";
import type { TGatewayServices } from "../bootstrap/services";
import { createStreamRestorer } from "../pii/restore";
import { LOG_EVENT } from "../platform/log-events";
import type { TTokenUsage } from "../policy/pricing";
import { estimateTextTokens } from "../policy/token-estimate";
import { EProviderError, providerError, toProviderError } from "../providers/provider-error";
import { PROVIDER_EVENT, type TProviderEvent } from "../providers/provider-types";
import type { TRouteResult } from "../routing/router";
import type { TOpenedStream } from "../routing/stream-opener";
import type { TCallResult, TChatContext, TPrepared } from "./chat-types";
import type { TStreamWriter } from "./stream-writer";

type TStreamState = {
	guarded: string;
	finish: TFinishReason | null;
	usage: TTokenUsage | null;
};

const nextEvent = async (
	services: TGatewayServices,
	opened: TRouteResult<TOpenedStream>,
): Promise<TProviderEvent | null> => {
	const cancel = services.clock.setTimer(opened.runtime.idleTimeoutMs, (): void =>
		opened.controller.abort(providerError(ATTEMPT_OUTCOME.STALLED)),
	);
	try {
		const next = await opened.value.iterator.next();
		return next.done === true ? null : next.value;
	} finally {
		cancel();
	}
};

const apply = (state: TStreamState, event: TProviderEvent): TStreamState =>
	match(event)
		.with({ type: PROVIDER_EVENT.DELTA }, (delta) => ({ ...state, guarded: state.guarded + delta.text }))
		.with({ type: PROVIDER_EVENT.FINISH }, (finish) => ({ ...state, finish: finish.reason }))
		.with({ type: PROVIDER_EVENT.USAGE }, (usage) => ({ ...state, usage: usage.usage }))
		.exhaustive();

export const pumpStream = async (
	services: TGatewayServices,
	context: TChatContext,
	prepared: TPrepared,
	opened: TRouteResult<TOpenedStream>,
	writer: TStreamWriter,
	ttftMs: number,
): Promise<TCallResult> => {
	const restorer = createStreamRestorer(prepared.guard.vault);
	let state: TStreamState = { guarded: "", finish: null, usage: null };
	let failure: EProviderError | null = null;
	await writer.role();
	try {
		let event: TProviderEvent | null = opened.value.first;
		while (event !== null) {
			state = apply(state, event);
			if (event.type === PROVIDER_EVENT.DELTA) {
				await writer.delta(restorer.push(event.text));
			}
			event = await nextEvent(services, opened);
		}
	} catch (error) {
		failure = error instanceof EProviderError ? error : toProviderError(error, opened.controller.signal);
	}
	await writer.delta(restorer.flush());
	const aborted = failure?.outcome === ATTEMPT_OUTCOME.ABORTED;
	await match(failure)
		.with(null, async (): Promise<void> => {
			await writer.finish(state.finish ?? FINISH_REASON.STOP);
			if (prepared.request.stream_options?.include_usage === true) {
				await writer.usage(state.usage);
			}
		})
		.when(
			() => aborted,
			async (): Promise<void> => undefined,
		)
		.otherwise(async (interrupted): Promise<void> => {
			const details = { provider: opened.target.providerId, outcome: interrupted.outcome };
			opened.runtime.breaker.onFailure();
			context.logger.warn(LOG_EVENT.STREAM_INTERRUPTED, details);
			await writer.interrupted(context.requestId, details);
		});
	await writer.done();
	const usage = state.usage ?? {
		inputTokens: prepared.inputEstimate,
		outputTokens: estimateTextTokens(state.guarded),
	};
	return {
		status: match(failure?.outcome)
			.with(undefined, () => REQUEST_STATUS.OK)
			.with(ATTEMPT_OUTCOME.ABORTED, () => REQUEST_STATUS.CLIENT_CLOSED)
			.otherwise(() => REQUEST_STATUS.STREAM_ERROR),
		httpStatus: 200,
		errorCode: failure === null || aborted ? null : ERROR_CODE.STREAM_INTERRUPTED,
		error: null,
		target: opened.target,
		usage,
		usageEstimated: state.usage === null,
		attempts: opened.attempts,
		guardedResponse: state.guarded,
		finishReason: state.finish,
		ttftMs,
		cacheHit: false,
	};
};
