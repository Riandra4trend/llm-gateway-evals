import { FINISH_REASON, REQUEST_STATUS } from "@lge/contracts";
import type { TGatewayServices } from "../bootstrap/services";
import { LOG_EVENT } from "../platform/log-events";
import { costMicro, priceOf } from "../policy/pricing";
import type { TCallResult, TChatContext, TPartial, TPrepared } from "./chat-types";
import { meterCall } from "./meter-call";

const isPrepared = (call: TPartial | TPrepared): call is TPrepared => "alias" in call;

const costOf = (services: TGatewayServices, result: TCallResult): number =>
	result.cacheHit || result.target === null || result.usage === null
		? 0
		: costMicro(priceOf(services.prices, result.target.providerId, result.target.model), result.usage);

const storeInCache = (
	services: TGatewayServices,
	prepared: TPrepared,
	result: TCallResult,
	now: number,
): void => {
	if (
		prepared.cacheKey === null ||
		result.status !== REQUEST_STATUS.OK ||
		result.finishReason !== FINISH_REASON.STOP ||
		result.target === null ||
		result.usage === null
	) {
		return;
	}
	services.cache.set(prepared.cacheKey, {
		text: result.guardedResponse,
		finishReason: result.finishReason,
		inputTokens: result.usage.inputTokens,
		outputTokens: result.usage.outputTokens,
		providerId: result.target.providerId,
		model: result.target.model,
		storedAt: now,
	});
};

export const finishCall = (
	services: TGatewayServices,
	context: TChatContext,
	call: TPartial | TPrepared,
	result: TCallResult,
): number => {
	const now = services.clock.now();
	const cost = costOf(services, result);
	const prepared = isPrepared(call) ? call : null;
	if (prepared?.reservation) {
		const overrun = services.ledger.settle(prepared.reservation, cost);
		if (overrun > 0) {
			context.logger.warn(LOG_EVENT.BUDGET_OVERRUN, { overrun_micro_idr: overrun, key_id: context.key.id });
		}
	}
	if (call.reservedTokens > 0) {
		const used =
			result.cacheHit || result.usage === null ? 0 : result.usage.inputTokens + result.usage.outputTokens;
		void services.limiter
			.adjustTokens(
				context.key.id,
				{ rpm: context.key.rpmLimit, tpm: context.key.tpmLimit },
				used - call.reservedTokens,
			)
			.catch((error: unknown) => context.logger.error(LOG_EVENT.CHAT_FAILED, { err: error }));
	}
	meterCall(services, context, call, result, cost, now);
	if (prepared !== null) {
		storeInCache(services, prepared, result, now);
	}
	services.keyRepo.touch(context.key.id, now);
	return cost;
};
