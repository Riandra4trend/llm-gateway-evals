import { GRADE_NOTE, GRADER_KIND, type TGrade } from "@lge/contracts";
import { A } from "@mobily/ts-belt";
import Ajv from "ajv";
import { fillMessage, GRADE_MESSAGE } from "../messages/grades/message";
import type { TGraderConfig } from "../suite";
import { extractJson, type TGradeInput, type TGrader } from "./grader-types";

type TSchemaConfig = Extract<TGraderConfig, { kind: typeof GRADER_KIND.JSON_SCHEMA }>;
type TJudgeConfig = Extract<TGraderConfig, { kind: typeof GRADER_KIND.LLM_JUDGE }>;

const JUDGE_MIN = 1;
const JUDGE_SPAN = 4;

export const jsonSchemaGrader = (config: TSchemaConfig): TGrader => {
	const validate = new Ajv({ strict: false, allErrors: false }).compile(config.schema);
	return async (input: TGradeInput): Promise<TGrade> => {
		const parsed = extractJson(input.output);
		if (parsed === undefined) {
			return {
				kind: GRADER_KIND.JSON_SCHEMA,
				score: 0,
				passed: false,
				note: GRADE_NOTE.INVALID_JSON,
				detail: GRADE_MESSAGE.NOT_JSON,
			};
		}
		const valid = validate(parsed);
		const firstError = A.head(validate.errors ?? []);
		return {
			kind: GRADER_KIND.JSON_SCHEMA,
			score: valid ? 1 : 0,
			passed: valid,
			note: valid ? GRADE_NOTE.SCHEMA_VALID : GRADE_NOTE.SCHEMA_INVALID,
			detail: valid
				? GRADE_MESSAGE.SCHEMA_OK
				: fillMessage(GRADE_MESSAGE.SCHEMA_ERROR, {
						path: firstError?.instancePath || GRADE_MESSAGE.ROOT_PATH,
						message: firstError?.message ?? GRADE_MESSAGE.NOTHING,
					}),
		};
	};
};

export const llmJudgeGrader =
	(config: TJudgeConfig): TGrader =>
	async (input: TGradeInput): Promise<TGrade> => {
		const verdict = await input.judge(
			config.rubric,
			input.evalCase.vars[config.questionVar] ?? "",
			input.output,
		);
		if (verdict === null) {
			return {
				kind: GRADER_KIND.LLM_JUDGE,
				score: 0,
				passed: false,
				note: GRADE_NOTE.JUDGE_UNPARSEABLE,
				detail: GRADE_MESSAGE.JUDGE_UNPARSEABLE,
			};
		}
		return {
			kind: GRADER_KIND.LLM_JUDGE,
			score: (verdict.score - JUDGE_MIN) / JUDGE_SPAN,
			passed: verdict.score >= config.passScore,
			note: GRADE_NOTE.JUDGE_SCORED,
			detail: fillMessage(GRADE_MESSAGE.JUDGE_SCORE, { score: verdict.score, reason: verdict.reason }),
		};
	};
