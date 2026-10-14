import {
	CACHE_RESULT,
	ERROR_CODE,
	FALLBACK_DIRECTIVE,
	SPAN_STATUS,
	type TCacheResult,
	type TChatCompletionRequest,
	type TPiiKind,
} from "@lge/contracts";
import { A, D } from "@mobily/ts-belt";
import { match } from "ts-pattern";
import type { TGatewayServices } from "../bootstrap/services";
import { cacheKeyFor } from "../cache/request-hash";
import type { TCachedCompletion } from "../cache/response-cache";
import { SPAN_ATTR, SPAN_NAME } from "../observability/span-names";
import { guardMessages, type TGuardOutcome } from "../pii/guard";
import { gatewayError, isGatewayError } from "../platform/errors";
import { estimatePromptTokens } from "../policy/token-estimate";
import type { TProviderMessage } from "../providers/provider-types";
import { acquireRate, reserveBudget } from "./admission";
import type { TCallParams, TChatContext, TPartial, TPrepareResult } from "./chat-types";
import { buildMessages, callParams, deadlineFor, isCacheable, resolveAlias } from "./request-plan";

export const cacheResultOf = (cacheKey: string | null, cached: TCachedCompletion | null): TCacheResult =>
	match({ keyed: cacheKey !== null, hit: cached !== null })
		.with({ keyed: false }, () => CACHE_RESULT.BYPASS)
		.with({ hit: true }, () => CACHE_RESULT.HIT)
		.otherwise(() => CACHE_RESULT.MISS);

const runGuard = (
	services: TGatewayServices,
	context: TChatContext,
	messages: ReadonlyArray<TProviderMessage>,
): TGuardOutcome<TProviderMessage> => {
	const span = context.trace.start(SPAN_NAME.GUARD, context.trace.root.spanId);
	const guard = guardMessages(messages, context.key.piiMode);
	A.forEach(D.toPairs(guard.counts as Record<string, number>), ([kind, count]) => {
		services.metrics.pii(kind as TPiiKind, guard.mode, count);
	});
	span.setAttributes({
		[SPAN_ATTR.PII_MODE]: guard.mode,
		[SPAN_ATTR.PII_FINDINGS]: A.length(guard.findings),
	});
	span.end(guard.blocked ? SPAN_STATUS.ERROR : SPAN_STATUS.OK);
	return guard;
};

const cacheKeyOf = (
	context: TChatContext,
	aliasName: string,
	messages: ReadonlyArray<TProviderMessage>,
	params: TCallParams,
): string =>
	cacheKeyFor({
		scope: context.key.team,
		alias: aliasName,
		messages,
		maxTokens: params.maxTokens,
		temperature: params.temperature ?? 1,
		topP: params.topP ?? 1,
		stop: params.stop,
		seed: params.seed,
		jsonMode: params.jsonMode,
	});

export const prepareCall = async (
	services: TGatewayServices,
	context: TChatContext,
	request: TChatCompletionRequest,
): Promise<TPrepareResult> => {
	let partial: TPartial = {
		aliasName: request.model,
		stream: request.stream,
		guard: null,
		reservedTokens: 0,
	};
	const span = context.trace.start(SPAN_NAME.POLICY, context.trace.root.spanId);
	try {
		const alias = resolveAlias(services, context.key, request.model);
		const rawMessages = buildMessages(services, request);
		const params = callParams(alias, request);
		const inputEstimate = estimatePromptTokens(rawMessages);
		const reservedTokens = inputEstimate + params.maxTokens;
		const rate = await acquireRate(services, context.key, reservedTokens);
		partial = { ...partial, reservedTokens };
		const guard = runGuard(services, context, rawMessages);
		partial = { ...partial, guard };
		if (guard.blocked) {
			throw gatewayError(ERROR_CODE.PII_BLOCKED, { kinds: guard.counts });
		}
		const fallback = context.fallbackControl !== FALLBACK_DIRECTIVE.OFF;
		const chain = fallback ? alias.chain : A.take(alias.chain, 1);
		const cacheKey = isCacheable(context.key, params, context.cacheControl)
			? cacheKeyOf(context, alias.alias, guard.messages, params)
			: null;
		const cached = cacheKey === null ? null : (services.cache.get(cacheKey) ?? null);
		services.metrics.cache(cacheResultOf(cacheKey, cached));
		const budget =
			cached === null ? reserveBudget(services, context.key, chain, inputEstimate, params.maxTokens) : null;
		span.setAttributes({
			[SPAN_ATTR.ALIAS]: alias.alias,
			[SPAN_ATTR.CACHE]: cacheResultOf(cacheKey, cached),
			[SPAN_ATTR.RESERVED_MICRO_IDR]: budget?.reservation.amountMicro ?? 0,
		});
		span.end();
		return {
			ok: true,
			prepared: {
				...partial,
				request,
				alias,
				chain,
				guard,
				messages: guard.messages,
				params,
				inputEstimate,
				reservation: budget?.reservation ?? null,
				cacheKey,
				cached,
				remainingRequests: rate.remainingRequests,
				remainingTokens: rate.remainingTokens,
				budgetRemainingMicro: budget?.remainingMicro ?? null,
				fallback,
				deadlineMs: deadlineFor(services.config, context.timeoutHeader),
			},
		};
	} catch (error) {
		span.end(SPAN_STATUS.ERROR);
		if (!isGatewayError(error)) {
			throw error;
		}
		return { ok: false, error, partial };
	}
};
