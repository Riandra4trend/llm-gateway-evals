import { GRADER_KIND } from "@lge/contracts";
import { match } from "ts-pattern";
import type { TGraderConfig } from "../suite";
import { citationGrader, exactGrader, regexGrader } from "./basic-graders";
import type { TGrader } from "./grader-types";
import { jsonSchemaGrader, llmJudgeGrader } from "./model-graders";

export const buildGrader = (config: TGraderConfig): TGrader =>
	match(config)
		.with({ kind: GRADER_KIND.EXACT }, exactGrader)
		.with({ kind: GRADER_KIND.REGEX }, regexGrader)
		.with({ kind: GRADER_KIND.JSON_SCHEMA }, jsonSchemaGrader)
		.with({ kind: GRADER_KIND.CITATION }, citationGrader)
		.with({ kind: GRADER_KIND.LLM_JUDGE }, llmJudgeGrader)
		.exhaustive();

export type { TGradeInput, TGrader, TJudge, TJudgeVerdict } from "./grader-types";
export { extractJson } from "./grader-types";
