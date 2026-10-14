import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { A } from "@mobily/ts-belt";
import { z } from "zod";
import { EEvalInput, EVAL_ISSUE } from "./eval-errors";

export const evalCaseSchema = z.object({
	id: z.string().min(1),
	vars: z.record(z.string(), z.string()),
	expected: z.record(z.string(), z.union([z.string(), z.array(z.string())])).default({}),
	tags: z.array(z.string()).default([]),
});
export type TEvalCase = z.infer<typeof evalCaseSchema>;

export type TDataset = {
	name: string;
	cases: ReadonlyArray<TEvalCase>;
	sha256: string;
};

const SHA256 = "sha256";
const HEX = "hex";

const jsonLine = (line: string, lineNumber: number): unknown => {
	try {
		return JSON.parse(line);
	} catch {
		throw new EEvalInput(EVAL_ISSUE.INVALID_JSON, { line: lineNumber });
	}
};

const parseLine = (line: string, lineNumber: number): TEvalCase => {
	const parsed = evalCaseSchema.safeParse(jsonLine(line, lineNumber));
	if (!parsed.success) {
		throw new EEvalInput(EVAL_ISSUE.INVALID_CASE, {
			line: lineNumber,
			issues: A.map(
				parsed.error.issues,
				(issue) => `${A.join(A.map(issue.path, String), ".")}: ${issue.message}`,
			),
		});
	}
	return parsed.data;
};

export const parseDataset = (name: string, text: string): TDataset => {
	const lines = A.filter(
		A.mapWithIndex(text.split(/\r?\n/), (index, line) => ({ line: line.trim(), number: index + 1 })),
		(entry) => entry.line !== "" && !entry.line.startsWith("//"),
	);
	const cases = A.map(lines, (entry) => parseLine(entry.line, entry.number));
	const ids = A.map(cases, (item) => item.id);
	if (A.length(A.uniq(ids)) !== A.length(ids)) {
		throw new EEvalInput(EVAL_ISSUE.DUPLICATE_ID, { name });
	}
	return { name, cases, sha256: createHash(SHA256).update(text).digest(HEX) };
};

export const loadDataset = (name: string, path: string): TDataset =>
	parseDataset(name, readFileSync(path, "utf8"));
