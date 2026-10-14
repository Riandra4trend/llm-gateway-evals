import { z } from "zod";
import { PII_MODE } from "../keys/pii";
import { PII_FILTER, REQUEST_STATUS, SPAN_STATUS } from "../keys/request";

export const requestRowSchema = z.object({
	id: z.string(),
	ts: z.int(),
	keyId: z.string(),
	keyName: z.string(),
	team: z.string(),
	alias: z.string(),
	providerId: z.string().nullable(),
	model: z.string().nullable(),
	stream: z.boolean(),
	status: z.enum(REQUEST_STATUS),
	httpStatus: z.int(),
	errorCode: z.string().nullable(),
	cacheHit: z.boolean(),
	inputTokens: z.int(),
	outputTokens: z.int(),
	usageEstimated: z.boolean(),
	costMicroIdr: z.int(),
	latencyMs: z.int(),
	ttftMs: z.int().nullable(),
	attempts: z.int(),
	fallback: z.boolean(),
	piiMode: z.enum(PII_MODE),
	piiCounts: z.record(z.string(), z.int()),
	traceId: z.string(),
});
export type TRequestRow = z.infer<typeof requestRowSchema>;

export const requestPageSchema = z.object({
	items: z.array(requestRowSchema).readonly(),
	nextCursor: z.string().nullable(),
	total: z.int(),
});
export type TRequestPage = z.infer<typeof requestPageSchema>;

export const spanAttributeSchema = z.union([z.string(), z.number(), z.boolean()]);

export const spanSchema = z.object({
	spanId: z.string(),
	parentSpanId: z.string().nullable(),
	name: z.string(),
	startMs: z.int(),
	endMs: z.int(),
	status: z.enum(SPAN_STATUS),
	attributes: z.record(z.string(), spanAttributeSchema),
});
export type TSpan = z.infer<typeof spanSchema>;

export const requestDetailSchema = requestRowSchema.extend({
	promptPreview: z.string(),
	responsePreview: z.string(),
	spans: z.array(spanSchema).readonly(),
});
export type TRequestDetail = z.infer<typeof requestDetailSchema>;

export const requestFilterSchema = z.object({
	status: z.enum(REQUEST_STATUS).optional(),
	keyId: z.string().optional(),
	pii: z.enum(PII_FILTER).optional(),
	q: z.string().max(128).optional(),
	cursor: z.string().max(128).optional(),
	limit: z.coerce.number().int().min(1).max(200).default(50),
});
export type TRequestFilter = z.infer<typeof requestFilterSchema>;
