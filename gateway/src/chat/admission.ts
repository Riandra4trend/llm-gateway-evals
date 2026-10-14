import { ERROR_CODE, HEADER, MS_PER_SECOND, microToRupiah } from "@lge/contracts";
import { A } from "@mobily/ts-belt";
import type { TGatewayServices } from "../bootstrap/services";
import type { TKeyRecord } from "../metering/key-repo";
import { gatewayError } from "../platform/errors";
import type { TReservation } from "../policy/budget-ledger";
import { priceOf, worstCaseMicro } from "../policy/pricing";
import type { TRouteTarget } from "../routing/router";

export type TRateGrant = {
	remainingRequests: number;
	remainingTokens: number;
};

export type TBudgetGrant = {
	reservation: TReservation;
	remainingMicro: number;
};

const roundRupiah = (micro: number): number => Math.round(microToRupiah(micro) * 100) / 100;

export const acquireRate = async (
	services: TGatewayServices,
	key: TKeyRecord,
	tokens: number,
): Promise<TRateGrant> => {
	const decision = await services.limiter.acquire(key.id, { rpm: key.rpmLimit, tpm: key.tpmLimit }, tokens);
	if (decision.allowed) {
		return { remainingRequests: decision.remainingRequests, remainingTokens: decision.remainingTokens };
	}
	services.metrics.rateLimited(decision.limit);
	if (decision.tooLarge) {
		throw gatewayError(ERROR_CODE.REQUEST_TOO_LARGE, {
			limit: decision.limit,
			tokens,
			tpm_limit: key.tpmLimit,
		});
	}
	throw gatewayError(
		ERROR_CODE.RATE_LIMITED,
		{ limit: decision.limit, retry_after_ms: decision.retryAfterMs },
		{ [HEADER.RETRY_AFTER]: String(Math.max(1, Math.ceil(decision.retryAfterMs / MS_PER_SECOND))) },
	);
};

export const reserveBudget = (
	services: TGatewayServices,
	key: TKeyRecord,
	chain: ReadonlyArray<TRouteTarget>,
	inputTokens: number,
	maxTokens: number,
): TBudgetGrant => {
	const prices = A.map(chain, (target) => priceOf(services.prices, target.providerId, target.model));
	const decision = services.ledger.reserve(
		key.id,
		key.monthlyBudgetIdr,
		worstCaseMicro(prices, inputTokens, maxTokens),
	);
	if (!decision.ok) {
		throw gatewayError(ERROR_CODE.BUDGET_EXCEEDED, {
			budget_idr: key.monthlyBudgetIdr,
			spent_idr: roundRupiah(decision.spentMicro),
			reserved_idr: roundRupiah(decision.reservedMicro),
			requested_idr: roundRupiah(decision.requestedMicro),
		});
	}
	return { reservation: decision.reservation, remainingMicro: decision.remainingMicro };
};
