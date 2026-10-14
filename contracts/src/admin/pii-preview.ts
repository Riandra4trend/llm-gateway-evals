import { z } from "zod";
import { PII_CONFIDENCE, PII_KIND, PII_MODE, PII_REASON } from "../keys/pii";

export const PII_PREVIEW_LIMITS = {
	MAX_TEXT: 20_000,
} as const;

export const piiPreviewInputSchema = z.object({
	text: z.string().max(PII_PREVIEW_LIMITS.MAX_TEXT),
	mode: z.enum(PII_MODE),
});
export type TPiiPreviewInput = z.infer<typeof piiPreviewInputSchema>;

export const piiFindingSchema = z.object({
	kind: z.enum(PII_KIND),
	start: z.int(),
	end: z.int(),
	confidence: z.enum(PII_CONFIDENCE),
	reason: z.enum(PII_REASON),
	replacement: z.string(),
});
export type TPiiFinding = z.infer<typeof piiFindingSchema>;

export const piiPreviewSchema = z.object({
	mode: z.enum(PII_MODE),
	blocked: z.boolean(),
	output: z.string(),
	findings: z.array(piiFindingSchema).readonly(),
});
export type TPiiPreview = z.infer<typeof piiPreviewSchema>;
