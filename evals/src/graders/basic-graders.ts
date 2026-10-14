import { GRADE_NOTE, GRADER_KIND, type TGrade } from "@lge/contracts";
import { A } from "@mobily/ts-belt";
import { match } from "ts-pattern";
import { fillMessage, GRADE_MESSAGE } from "../messages/grades/message";
import type { TGraderConfig } from "../suite";
import {
	expectedList,
	expectedText,
	extractJson,
	fieldOf,
	type TGradeInput,
	type TGrader,
} from "./grader-types";

type TExactConfig = Extract<TGraderConfig, { kind: typeof GRADER_KIND.EXACT }>;
type TRegexConfig = Extract<TGraderConfig, { kind: typeof GRADER_KIND.REGEX }>;
type TCitationConfig = Extract<TGraderConfig, { kind: typeof GRADER_KIND.CITATION }>;

const UNKNOWN_SOURCE_PENALTY = 0.5;
const GLOBAL = "g";

export const exactGrader =
	(config: TExactConfig): TGrader =>
	async (input: TGradeInput): Promise<TGrade> => {
		const normalise = (value: string): string =>
			config.caseSensitive ? value.trim() : value.trim().toLowerCase();
		const expected = expectedText(input.evalCase, config.expectedKey);
		const actual =
			config.field === undefined ? input.output : fieldOf(extractJson(input.output), config.field);
		const passed = actual !== undefined && normalise(actual) === normalise(expected);
		return {
			kind: GRADER_KIND.EXACT,
			score: passed ? 1 : 0,
			passed,
			note: passed ? GRADE_NOTE.MATCH : GRADE_NOTE.MISMATCH,
			detail: fillMessage(GRADE_MESSAGE.EXPECTED_GOT, { expected, actual: actual ?? GRADE_MESSAGE.NOTHING }),
		};
	};

export const regexGrader = (config: TRegexConfig): TGrader => {
	const pattern = new RegExp(config.pattern, config.flags);
	return async (input: TGradeInput): Promise<TGrade> => {
		const matched = pattern.test(input.output);
		const passed = matched === config.expectMatch;
		return {
			kind: GRADER_KIND.REGEX,
			score: passed ? 1 : 0,
			passed,
			note: matched ? GRADE_NOTE.PATTERN_FOUND : GRADE_NOTE.PATTERN_MISSING,
			detail: fillMessage(
				config.expectMatch ? GRADE_MESSAGE.PATTERN_EXPECTED : GRADE_MESSAGE.PATTERN_FORBIDDEN,
				{
					pattern: config.pattern,
				},
			),
		};
	};
};

export const citationGrader =
	(config: TCitationConfig): TGrader =>
	async (input: TGradeInput): Promise<TGrade> => {
		const found = A.uniq(
			A.map([...input.output.matchAll(new RegExp(config.pattern, GLOBAL))], (hit) => hit[1] ?? hit[0]),
		);
		const required = A.uniq(expectedList(input.evalCase, config.requiredKey));
		const allowed = new Set(
			config.allowedKey === undefined ? required : expectedList(input.evalCase, config.allowedKey),
		);
		const missing = A.filter(required, (source) => !A.includes(found, source));
		const unknown = A.filter(found, (source) => !allowed.has(source));
		const coverage = A.isEmpty(required) ? 1 : (A.length(required) - A.length(missing)) / A.length(required);
		const passed = A.isEmpty(missing) && A.isEmpty(unknown);
		const join = (items: ReadonlyArray<string>): string => A.join(items, GRADE_MESSAGE.LIST_JOINER);
		const verdict = match({ hasUnknown: A.isNotEmpty(unknown), passed })
			.with({ hasUnknown: true }, () => ({
				note: GRADE_NOTE.CITATIONS_UNKNOWN,
				detail: fillMessage(GRADE_MESSAGE.CITATIONS_UNKNOWN, { unknown: join(unknown) }),
			}))
			.with({ passed: true }, () => ({
				note: GRADE_NOTE.CITATIONS_COMPLETE,
				detail: fillMessage(GRADE_MESSAGE.CITATIONS_OK, { found: join(found) }),
			}))
			.otherwise(() => ({
				note: GRADE_NOTE.CITATIONS_MISSING,
				detail: fillMessage(GRADE_MESSAGE.CITATIONS_MISSING, { missing: join(missing) }),
			}));
		return {
			kind: GRADER_KIND.CITATION,
			score: A.isEmpty(unknown) ? coverage : coverage * UNKNOWN_SOURCE_PENALTY,
			passed,
			...verdict,
		};
	};
