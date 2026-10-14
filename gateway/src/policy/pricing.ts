import { ERROR_CODE, tokenCostMicro } from "@lge/contracts";
import { A } from "@mobily/ts-belt";
import { gatewayError } from "../platform/errors";

export type TPrice = {
	inputIdrPerMTok: number;
	outputIdrPerMTok: number;
};

export type TPriceEntry = TPrice & {
	providerId: string;
	model: string;
};

export type TTokenUsage = {
	inputTokens: number;
	outputTokens: number;
};

export type TPriceTable = ReadonlyMap<string, TPrice>;

export const priceKey = (providerId: string, model: string): string => `${providerId}/${model}`;

export const createPriceTable = (entries: ReadonlyArray<TPriceEntry>): TPriceTable =>
	new Map(A.map(entries, (entry): [string, TPrice] => [priceKey(entry.providerId, entry.model), entry]));

export const priceOf = (table: TPriceTable, providerId: string, model: string): TPrice => {
	const price = table.get(priceKey(providerId, model));
	if (price === undefined) {
		throw gatewayError(ERROR_CODE.MODEL_NOT_PRICED, { provider: providerId, model });
	}
	return price;
};

export const costMicro = (price: TPrice, usage: TTokenUsage): number =>
	tokenCostMicro(usage.inputTokens, price.inputIdrPerMTok) +
	tokenCostMicro(usage.outputTokens, price.outputIdrPerMTok);

export const worstCaseMicro = (
	prices: ReadonlyArray<TPrice>,
	inputTokens: number,
	maxOutputTokens: number,
): number =>
	A.reduce(prices, 0, (highest, price) =>
		Math.max(highest, costMicro(price, { inputTokens, outputTokens: maxOutputTokens })),
	);
