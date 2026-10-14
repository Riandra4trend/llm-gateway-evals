import { readdirSync } from "node:fs";
import { join } from "node:path";
import { A, D } from "@mobily/ts-belt";
import { describe, expect, it } from "vitest";
import { loadDataset, parseDataset } from "./dataset";
import { EEvalInput, EVAL_ISSUE } from "./eval-errors";
import { loadSuite, suitePathFor } from "./suite";
import { loadPromptFiles } from "./target/prompt-seed";

const DATASETS = "evals/datasets";

describe("parseDataset", () => {
	it("parses JSONL cases, skips blank lines and fingerprints the file", () => {
		const text = '{"id":"a","vars":{"q":"x"}}\n\n{"id":"b","vars":{"q":"y"},"expected":{"answer":"z"}}\n';
		const dataset = parseDataset("demo", text);
		expect(A.map(dataset.cases, (item) => item.id)).toEqual(["a", "b"]);
		expect(dataset.sha256).toMatch(/^[0-9a-f]{64}$/);
	});

	it("names the line of invalid JSON and of an invalid case", () => {
		const invalidJson = (): unknown => parseDataset("demo", '{"id":"a","vars":{}}\n{oops');
		expect(invalidJson).toThrowError(EEvalInput);
		try {
			parseDataset("demo", '{"id":"a","vars":{}}\n{"vars":{}}');
		} catch (error) {
			expect(error).toMatchObject({ issue: EVAL_ISSUE.INVALID_CASE, details: { line: 2 } });
		}
	});

	it("refuses duplicate case ids", () => {
		expect(() => parseDataset("demo", '{"id":"a","vars":{}}\n{"id":"a","vars":{}}')).toThrowError(
			expect.objectContaining({ issue: EVAL_ISSUE.DUPLICATE_ID }),
		);
	});
});

describe("repository datasets", () => {
	it("every dataset has a valid suite and enough cases", () => {
		const files = A.filter(readdirSync(DATASETS), (file) => file.endsWith(".jsonl"));
		expect(A.length(files)).toBeGreaterThanOrEqual(2);
		A.forEach(files, (file) => {
			const suite = loadSuite(suitePathFor(join(DATASETS, file)));
			const dataset = loadDataset(suite.name, join(DATASETS, file));
			expect(A.length(dataset.cases)).toBeGreaterThanOrEqual(suite.minCases);
		});
	});

	it("every prompt file points its labels at versions that exist", () => {
		A.forEach(loadPromptFiles("evals/prompts"), (prompt) => {
			A.forEach(D.values(prompt.labels), (version) => {
				expect(version).toBeLessThanOrEqual(A.length(prompt.versions));
			});
		});
	});
});
