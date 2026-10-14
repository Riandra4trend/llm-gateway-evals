import { z } from "zod";
import { BREAKER_STATE, PROVIDER_KIND, PROVIDER_TRUST } from "../keys/provider";

export const providerHealthSchema = z.object({
	id: z.string(),
	kind: z.enum(PROVIDER_KIND),
	trust: z.enum(PROVIDER_TRUST),
	state: z.enum(BREAKER_STATE),
	failureRate: z.number(),
	windowCalls: z.int(),
	openedAt: z.int().nullable(),
	nextProbeAt: z.int().nullable(),
	requests1h: z.int(),
	errors1h: z.int(),
	p95LatencyMs1h: z.number().nullable(),
	models: z.array(z.string()).readonly(),
});
export type TProviderHealth = z.infer<typeof providerHealthSchema>;

export const aliasTargetSchema = z.object({
	providerId: z.string(),
	model: z.string(),
	inputIdrPerMTok: z.int(),
	outputIdrPerMTok: z.int(),
});
export type TAliasTarget = z.infer<typeof aliasTargetSchema>;

export const aliasSchema = z.object({
	alias: z.string(),
	description: z.string(),
	defaultMaxTokens: z.int(),
	chain: z.array(aliasTargetSchema).readonly(),
});
export type TAlias = z.infer<typeof aliasSchema>;

export const routingSchema = z.object({
	upstreamMode: z.string(),
	providers: z.array(providerHealthSchema).readonly(),
	aliases: z.array(aliasSchema).readonly(),
});
export type TRouting = z.infer<typeof routingSchema>;
