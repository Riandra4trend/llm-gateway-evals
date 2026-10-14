import { PROVIDER_KIND } from "@lge/contracts";
import { A } from "@mobily/ts-belt";
import { match } from "ts-pattern";
import type { TProviderConfig } from "../bootstrap/gateway-config";
import type { TClock } from "../platform/clock";
import type { TAdapterOptions } from "./adapter-options";
import { createAnthropicAdapter } from "./anthropic/anthropic-adapter";
import { createFakeProvider } from "./fake/fake-provider";
import { createGeminiAdapter } from "./gemini/gemini-adapter";
import type { TFetch } from "./http/post";
import { createOllamaAdapter } from "./ollama/ollama-adapter";
import { createOpenAiAdapter } from "./openai/openai-adapter";
import type { TProviderAdapter } from "./provider-types";

export type TAdapterFactoryDeps = {
	fetch: TFetch;
	clock: TClock;
	env: Readonly<Record<string, string | undefined>>;
	overrides: ReadonlyArray<TProviderAdapter>;
};

export const buildAdapter = (config: TProviderConfig, deps: TAdapterFactoryDeps): TProviderAdapter => {
	const override = A.find(deps.overrides, (adapter) => adapter.id === config.id);
	if (override !== undefined && override !== null) {
		return override;
	}
	const options: TAdapterOptions = {
		id: config.id,
		trust: config.trust,
		baseUrl: config.baseUrl,
		apiKey: config.apiKeyEnv === undefined ? null : (deps.env[config.apiKeyEnv] ?? null),
		fetch: deps.fetch,
		clock: deps.clock,
	};
	return match(config.kind)
		.with(PROVIDER_KIND.OPENAI, () => createOpenAiAdapter(options))
		.with(PROVIDER_KIND.ANTHROPIC, () => createAnthropicAdapter(options))
		.with(PROVIDER_KIND.GEMINI, () => createGeminiAdapter(options))
		.with(PROVIDER_KIND.OLLAMA, () => createOllamaAdapter(options))
		.with(PROVIDER_KIND.FAKE, () =>
			createFakeProvider({ id: config.id, clock: deps.clock, trust: config.trust }),
		)
		.exhaustive();
};
