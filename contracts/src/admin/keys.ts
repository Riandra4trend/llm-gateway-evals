import { z } from "zod";
import { PII_MODE } from "../keys/pii";
import { KEY_STATUS } from "../keys/request";

export const KEY_LIMITS = {
	MAX_RPM: 100_000,
	MAX_TPM: 50_000_000,
	MAX_MONTHLY_BUDGET_IDR: 1_000_000_000,
} as const;

export const KEY_ISSUE = {
	NAME_TAKEN: "name_taken",
	UNKNOWN_ALIAS: "unknown_alias",
} as const;

export const fieldIssueSchema = z.object({
	loc: z.array(z.union([z.string(), z.number()])).readonly(),
	msg: z.string(),
});
export type TFieldIssueView = z.infer<typeof fieldIssueSchema>;

export const apiKeySchema = z.object({
	id: z.string(),
	name: z.string(),
	team: z.string(),
	prefix: z.string(),
	status: z.enum(KEY_STATUS),
	piiMode: z.enum(PII_MODE),
	cacheEnabled: z.boolean(),
	allowedModels: z.array(z.string()).readonly(),
	rpmLimit: z.int(),
	tpmLimit: z.int(),
	monthlyBudgetIdr: z.int(),
	monthSpendMicroIdr: z.int(),
	reservedMicroIdr: z.int(),
	requests24h: z.int(),
	lastUsedAt: z.int().nullable(),
	createdAt: z.int(),
});
export type TApiKey = z.infer<typeof apiKeySchema>;

export const apiKeyListSchema = z.object({ items: z.array(apiKeySchema).readonly() });
export type TApiKeyList = z.infer<typeof apiKeyListSchema>;

export const keyCreateInputSchema = z.object({
	name: z
		.string()
		.min(3)
		.max(64)
		.regex(/^[a-z0-9][a-z0-9-]*$/),
	team: z.string().min(2).max(64),
	allowedModels: z.array(z.string().min(1)).min(1).max(32).readonly(),
	rpmLimit: z.int().positive().max(KEY_LIMITS.MAX_RPM),
	tpmLimit: z.int().positive().max(KEY_LIMITS.MAX_TPM),
	monthlyBudgetIdr: z.int().nonnegative().max(KEY_LIMITS.MAX_MONTHLY_BUDGET_IDR),
	piiMode: z.enum(PII_MODE),
	cacheEnabled: z.boolean(),
});
export type TKeyCreateInput = z.infer<typeof keyCreateInputSchema>;

export const keyUpdateInputSchema = keyCreateInputSchema.omit({ name: true }).partial();
export type TKeyUpdateInput = z.infer<typeof keyUpdateInputSchema>;

export const keyCreatedSchema = z.object({
	key: apiKeySchema,
	secret: z.string(),
});
export type TKeyCreated = z.infer<typeof keyCreatedSchema>;
