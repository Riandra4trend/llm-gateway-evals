import type { TGrade } from "@lge/contracts";
import { A, G } from "@mobily/ts-belt";
import { match, P } from "ts-pattern";
import type { TEvalCase } from "../dataset";

export type TJudgeVerdict = {
	score: number;
	reason: string;
};

export type TJudge = (rubric: string, question: string, answer: string) => Promise<TJudgeVerdict | null>;

export type TGradeInput = {
	evalCase: TEvalCase;
	output: string;
	judge: TJudge;
};

export type TGrader = (input: TGradeInput) => Promise<TGrade>;

const FENCED = /^```(?:json)?\s*\n([\s\S]*?)\n?```$/;

export const extractJson = (output: string): unknown => {
	const trimmed = output.trim();
	const body = FENCED.exec(trimmed)?.[1] ?? trimmed;
	try {
		return JSON.parse(body);
	} catch {
		return undefined;
	}
};

export const fieldOf = (value: unknown, field: string): string | undefined => {
	const found = G.isObject(value) ? (value as Record<string, unknown>)[field] : undefined;
	return G.isString(found) || G.isNumber(found) ? String(found) : undefined;
};

export const expectedList = (evalCase: TEvalCase, key: string): ReadonlyArray<string> =>
	match(evalCase.expected[key])
		.with(undefined, (): ReadonlyArray<string> => [])
		.with(P.string, (single): ReadonlyArray<string> => [single])
		.otherwise((many): ReadonlyArray<string> => many);

const LIST_SEPARATOR = ",";

export const expectedText = (evalCase: TEvalCase, key: string): string =>
	A.join(expectedList(evalCase, key), LIST_SEPARATOR);
