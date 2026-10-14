import { z } from "zod";
import { OVERVIEW_WINDOW, REQUEST_STATUS } from "../keys/request";

export const overviewKpisSchema = z.object({
	requests: z.int(),
	errorRate: z.number(),
	policyRejections: z.int(),
	p50LatencyMs: z.number().nullable(),
	p95LatencyMs: z.number().nullable(),
	p95TtftMs: z.number().nullable(),
	cacheHitRate: z.number(),
	fallbackRate: z.number(),
	spendMicroIdr: z.int(),
	monthSpendMicroIdr: z.int(),
	monthBudgetIdr: z.int(),
	piiDetections: z.int(),
	inputTokens: z.int(),
	outputTokens: z.int(),
});
export type TOverviewKpis = z.infer<typeof overviewKpisSchema>;

export const overviewBucketSchema = z.object({
	start: z.int(),
	requests: z.int(),
	errors: z.int(),
	rejected: z.int(),
	cached: z.int(),
	p50LatencyMs: z.number().nullable(),
	p95LatencyMs: z.number().nullable(),
	spendMicroIdr: z.int(),
});
export type TOverviewBucket = z.infer<typeof overviewBucketSchema>;

export const teamSpendSchema = z.object({
	team: z.string(),
	requests: z.int(),
	spendMicroIdr: z.int(),
	monthSpendMicroIdr: z.int(),
	monthBudgetIdr: z.int(),
});
export type TTeamSpend = z.infer<typeof teamSpendSchema>;

export const modelUsageSchema = z.object({
	providerId: z.string(),
	model: z.string(),
	requests: z.int(),
	inputTokens: z.int(),
	outputTokens: z.int(),
	spendMicroIdr: z.int(),
	p95LatencyMs: z.number().nullable(),
});
export type TModelUsage = z.infer<typeof modelUsageSchema>;

export const overviewSchema = z.object({
	window: z.enum(OVERVIEW_WINDOW),
	from: z.int(),
	to: z.int(),
	bucketMs: z.int(),
	kpis: overviewKpisSchema,
	series: z.array(overviewBucketSchema).readonly(),
	byTeam: z.array(teamSpendSchema).readonly(),
	byModel: z.array(modelUsageSchema).readonly(),
	statusCounts: z.array(z.object({ status: z.enum(REQUEST_STATUS), count: z.int() })).readonly(),
	piiByKind: z.array(z.object({ kind: z.string(), count: z.int() })).readonly(),
});
export type TOverview = z.infer<typeof overviewSchema>;
