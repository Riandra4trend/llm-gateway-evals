import { readFileSync } from "node:fs";
import { PROVIDER_KIND, PROVIDER_TRUST } from "@lge/contracts";
import { A } from "@mobily/ts-belt";
import { z } from "zod";
import { priceKey } from "../policy/pricing";

export const CONFIG_ISSUE = {
	UNKNOWN_PROVIDER: "unknown_provider",
	MISSING_PRICE: "missing_price",
	DUPLICATE_ID: "duplicate_id",
} as const;

const ID_PATTERN = /^[a-z0-9][a-z0-9-]*$/;

export const providerConfigSchema = z.object({
	id: z.string().regex(ID_PATTERN),
	kind: z.enum(PROVIDER_KIND),
	trust: z.enum(PROVIDER_TRUST).default(PROVIDER_TRUST.EXTERNAL),
	baseUrl: z.url(),
	apiKeyEnv: z.string().optional(),
	timeoutMs: z.int().positive().default(30_000),
	firstTokenTimeoutMs: z.int().positive().default(10_000),
	idleTimeoutMs: z.int().positive().default(15_000),
	maxRetries: z.int().min(0).max(3).default(1),
});
export type TProviderConfig = z.infer<typeof providerConfigSchema>;

export const aliasConfigSchema = z.object({
	alias: z.string().regex(ID_PATTERN),
	description: z.string(),
	defaultMaxTokens: z.int().positive(),
	maxTokensCap: z.int().positive(),
	chain: z.array(z.object({ providerId: z.string(), model: z.string().min(1) })).min(1),
});
export type TAliasConfig = z.infer<typeof aliasConfigSchema>;

export const priceConfigSchema = z.object({
	providerId: z.string(),
	model: z.string(),
	inputIdrPerMTok: z.int().nonnegative(),
	outputIdrPerMTok: z.int().nonnegative(),
});

export const gatewayConfigSchema = z
	.object({
		providers: z.array(providerConfigSchema).min(1),
		aliases: z.array(aliasConfigSchema).min(1),
		prices: z.array(priceConfigSchema),
		breaker: z.object({
			windowSize: z.int().min(1),
			minimumCalls: z.int().min(1),
			failureRateThreshold: z.number().gt(0).max(1),
			cooldownMs: z.int().positive(),
		}),
		retry: z.object({ baseDelayMs: z.int().positive(), maxDelayMs: z.int().positive() }),
		cache: z.object({ ttlMs: z.int().positive(), maxEntries: z.int().positive() }),
		deadline: z.object({ defaultMs: z.int().positive(), maxMs: z.int().positive() }),
	})
	.superRefine((config, context): void => {
		const providerIds = new Set(A.map(config.providers, (provider) => provider.id));
		const priced = new Set(A.map(config.prices, (price) => priceKey(price.providerId, price.model)));
		if (providerIds.size !== A.length(config.providers)) {
			context.addIssue({ code: "custom", path: ["providers"], message: CONFIG_ISSUE.DUPLICATE_ID });
		}
		if (A.length(A.uniq(A.map(config.aliases, (alias) => alias.alias))) !== A.length(config.aliases)) {
			context.addIssue({ code: "custom", path: ["aliases"], message: CONFIG_ISSUE.DUPLICATE_ID });
		}
		A.forEach(config.aliases, (alias) => {
			A.forEach(alias.chain, (target) => {
				if (!providerIds.has(target.providerId)) {
					context.addIssue({
						code: "custom",
						path: ["aliases", alias.alias],
						message: CONFIG_ISSUE.UNKNOWN_PROVIDER,
					});
				}
				if (!priced.has(priceKey(target.providerId, target.model))) {
					context.addIssue({
						code: "custom",
						path: ["aliases", alias.alias],
						message: CONFIG_ISSUE.MISSING_PRICE,
					});
				}
			});
		});
	});
export type TGatewayConfig = z.infer<typeof gatewayConfigSchema>;

export const loadGatewayConfig = (path: string): TGatewayConfig =>
	gatewayConfigSchema.parse(JSON.parse(readFileSync(path, "utf8")));
