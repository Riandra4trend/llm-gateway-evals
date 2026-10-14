import { HEADER, microToRupiah } from "@lge/contracts";
import { A, D } from "@mobily/ts-belt";
import type { Context } from "hono";
import type { TAppEnv } from "../http/app-env";
import type { TPiiCounts } from "../pii/guard";
import type { TRouteTarget } from "../routing/router";
import type { TChatContext, TPrepared } from "./chat-types";
import { cacheResultOf } from "./prepare-call";

const PII_NONE = "none";

export const piiSummary = (counts: TPiiCounts): string => {
	const pairs = D.toPairs(counts as Record<string, number>);
	return A.isEmpty(pairs)
		? PII_NONE
		: A.join(
				A.map(pairs, ([kind, count]) => `${kind}=${count}`),
				",",
			);
};

export const responseHeaders = (
	context: TChatContext,
	prepared: TPrepared,
	target: TRouteTarget | null,
	attempts: number,
	costMicro: number | null,
): Readonly<Record<string, string>> => ({
	...(target === null
		? {}
		: { [HEADER.GATEWAY_PROVIDER]: target.providerId, [HEADER.GATEWAY_MODEL]: target.model }),
	[HEADER.GATEWAY_CACHE]: cacheResultOf(prepared.cacheKey, prepared.cached),
	[HEADER.GATEWAY_ATTEMPTS]: String(attempts),
	[HEADER.GATEWAY_PII]: piiSummary(prepared.guard.counts),
	[HEADER.RATELIMIT_LIMIT_REQUESTS]: String(context.key.rpmLimit),
	[HEADER.RATELIMIT_REMAINING_REQUESTS]: String(prepared.remainingRequests),
	[HEADER.RATELIMIT_LIMIT_TOKENS]: String(context.key.tpmLimit),
	[HEADER.RATELIMIT_REMAINING_TOKENS]: String(prepared.remainingTokens),
	...(prepared.budgetRemainingMicro === null
		? {}
		: {
				[HEADER.GATEWAY_BUDGET_REMAINING]: String(Math.floor(microToRupiah(prepared.budgetRemainingMicro))),
			}),
	...(costMicro === null ? {} : { [HEADER.GATEWAY_COST]: String(costMicro) }),
});

export const applyHeaders = (c: Context<TAppEnv>, headers: Readonly<Record<string, string>>): void => {
	A.forEach(D.toPairs(headers as Record<string, string>), ([name, value]) => {
		c.header(name, value);
	});
};
