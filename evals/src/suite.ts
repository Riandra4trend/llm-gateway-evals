import { readFileSync } from "node:fs";
import { GRADER_KIND } from "@lge/contracts";
import { z } from "zod";

export const DEFAULT_JUDGE_MODEL = "judge";
export const SUITE_SUFFIX = ".suite.json";
export const DATASET_SUFFIX = ".jsonl";

const weight = z.number().positive().default(1);

export const graderConfigSchema = z.discriminatedUnion("kind", [
	z.object({
		kind: z.literal(GRADER_KIND.EXACT),
		weight,
		expectedKey: z.string(),
		field: z.string().optional(),
		caseSensitive: z.boolean().default(false),
	}),
	z.object({
		kind: z.literal(GRADER_KIND.REGEX),
		weight,
		pattern: z.string(),
		flags: z.string().default(""),
		expectMatch: z.boolean().default(true),
	}),
	z.object({
		kind: z.literal(GRADER_KIND.JSON_SCHEMA),
		weight,
		schema: z.record(z.string(), z.unknown()),
	}),
	z.object({
		kind: z.literal(GRADER_KIND.CITATION),
		weight,
		pattern: z.string(),
		requiredKey: z.string(),
		allowedKey: z.string().optional(),
	}),
	z.object({
		kind: z.literal(GRADER_KIND.LLM_JUDGE),
		weight,
		rubric: z.string().min(10),
		questionVar: z.string(),
		passScore: z.int().min(1).max(5).default(4),
	}),
]);
export type TGraderConfig = z.infer<typeof graderConfigSchema>;

export const suiteSchema = z.object({
	name: z.string().min(1),
	description: z.string(),
	prompt: z.string().min(1),
	model: z.string().min(1),
	judgeModel: z.string().default(DEFAULT_JUDGE_MODEL),
	minCases: z.int().positive().default(10),
	graders: z.array(graderConfigSchema).min(1),
});
export type TSuite = z.infer<typeof suiteSchema>;

export const suitePathFor = (datasetPath: string): string =>
	datasetPath.endsWith(DATASET_SUFFIX)
		? datasetPath.slice(0, -DATASET_SUFFIX.length) + SUITE_SUFFIX
		: datasetPath + SUITE_SUFFIX;

export const loadSuite = (path: string): TSuite => suiteSchema.parse(JSON.parse(readFileSync(path, "utf8")));
