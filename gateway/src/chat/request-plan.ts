import { CACHE_DIRECTIVE, ERROR_CODE, RESPONSE_FORMAT, type TChatCompletionRequest } from "@lge/contracts";
import { A } from "@mobily/ts-belt";
import { match, P } from "ts-pattern";
import type { TAliasConfig, TGatewayConfig } from "../bootstrap/gateway-config";
import type { TGatewayServices } from "../bootstrap/services";
import type { TKeyRecord } from "../metering/key-repo";
import { gatewayError } from "../platform/errors";
import { renderMessages } from "../prompts/prompt-render";
import type { TProviderMessage } from "../providers/provider-types";
import { toProviderMessages } from "./chat-input";
import type { TCallParams } from "./chat-types";

export const resolveAlias = (services: TGatewayServices, key: TKeyRecord, model: string): TAliasConfig => {
	const alias = services.aliases.get(model);
	if (alias === undefined) {
		throw gatewayError(ERROR_CODE.UNKNOWN_MODEL, { model });
	}
	if (!A.includes(key.allowedModels, model)) {
		throw gatewayError(ERROR_CODE.MODEL_NOT_ALLOWED, { model, allowed: key.allowedModels });
	}
	return alias;
};

export const buildMessages = (
	services: TGatewayServices,
	request: TChatCompletionRequest,
): ReadonlyArray<TProviderMessage> => {
	const prompt = request.prompt;
	const templated =
		prompt === undefined ? [] : renderMessages(services.prompts.resolve(prompt).messages, prompt.variables);
	return [...toProviderMessages(templated), ...toProviderMessages(request.messages)];
};

const stopList = (stop: TChatCompletionRequest["stop"]): ReadonlyArray<string> =>
	match(stop)
		.with(undefined, (): ReadonlyArray<string> => [])
		.with(P.string, (single): ReadonlyArray<string> => [single])
		.otherwise((many): ReadonlyArray<string> => many);

export const callParams = (alias: TAliasConfig, request: TChatCompletionRequest): TCallParams => ({
	maxTokens: Math.min(
		request.max_completion_tokens ?? request.max_tokens ?? alias.defaultMaxTokens,
		alias.maxTokensCap,
	),
	temperature: request.temperature ?? null,
	topP: request.top_p ?? null,
	stop: stopList(request.stop),
	seed: request.seed ?? null,
	jsonMode: request.response_format?.type === RESPONSE_FORMAT.JSON_OBJECT,
});

export const deadlineFor = (config: TGatewayConfig, header: string | undefined): number => {
	const requested = Number(header);
	return header !== undefined && Number.isFinite(requested) && requested > 0
		? Math.min(requested, config.deadline.maxMs)
		: config.deadline.defaultMs;
};

export const isCacheable = (
	key: TKeyRecord,
	params: TCallParams,
	cacheControl: string | undefined,
): boolean => key.cacheEnabled && params.temperature === 0 && cacheControl !== CACHE_DIRECTIVE.NO_STORE;
