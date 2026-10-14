import { z } from "zod";
import { GATE_REASON, GATE_VERDICT, GRADE_NOTE, GRADER_KIND } from "../keys/evals";

export const gradeSchema = z.object({
	kind: z.enum(GRADER_KIND),
	score: z.number().min(0).max(1),
	passed: z.boolean(),
	note: z.enum(GRADE_NOTE),
	detail: z.string(),
});
export type TGrade = z.infer<typeof gradeSchema>;

export const variantSchema = z.object({
	label: z.string(),
	model: z.string(),
	prompt: z.string().nullable(),
	promptVersion: z.int().nullable(),
});
export type TVariant = z.infer<typeof variantSchema>;

export const sampleResultSchema = z.object({
	output: z.string(),
	score: z.number().min(0).max(1),
	grades: z.array(gradeSchema).readonly(),
	latencyMs: z.int(),
	costMicroIdr: z.int(),
	errorCode: z.string().nullable(),
});
export type TSampleResult = z.infer<typeof sampleResultSchema>;

export const caseResultSchema = z.object({
	caseId: z.string(),
	baseline: sampleResultSchema,
	candidate: sampleResultSchema,
	diff: z.number(),
});
export type TCaseResult = z.infer<typeof caseResultSchema>;

export const intervalSchema = z.object({
	mean: z.number(),
	low: z.number(),
	high: z.number(),
});
export type TInterval = z.infer<typeof intervalSchema>;

export const comparisonSchema = z.object({
	baselineMean: z.number(),
	candidateMean: z.number(),
	diff: intervalSchema,
	confidence: z.number(),
	resamples: z.int(),
	seed: z.int(),
	wins: z.int(),
	losses: z.int(),
	ties: z.int(),
});
export type TComparison = z.infer<typeof comparisonSchema>;

export const graderComparisonSchema = z.object({
	kind: z.enum(GRADER_KIND),
	subject: z.string().nullable().default(null),
	baselineMean: z.number(),
	candidateMean: z.number(),
	diff: intervalSchema,
});
export type TGraderComparison = z.infer<typeof graderComparisonSchema>;

export const evalSummarySchema = z.object({
	id: z.string(),
	createdAt: z.int(),
	dataset: z.object({ name: z.string(), cases: z.int(), sha256: z.string() }),
	baseline: variantSchema,
	candidate: variantSchema,
	margin: z.number(),
	comparison: comparisonSchema,
	verdict: z.enum(GATE_VERDICT),
	reason: z.enum(GATE_REASON),
});
export type TEvalSummary = z.infer<typeof evalSummarySchema>;

export const evalReportSchema = evalSummarySchema.extend({
	graders: z.array(graderComparisonSchema).readonly(),
	cases: z.array(caseResultSchema).readonly(),
	judge: z.string().nullable(),
});
export type TEvalReport = z.infer<typeof evalReportSchema>;

export const evalRunListSchema = z.object({ items: z.array(evalSummarySchema).readonly() });
export type TEvalRunList = z.infer<typeof evalRunListSchema>;
