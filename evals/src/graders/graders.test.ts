import { GRADE_NOTE, GRADER_KIND } from "@lge/contracts";
import { describe, expect, it } from "vitest";
import type { TEvalCase } from "../dataset";
import type { TGraderConfig } from "../suite";
import { buildGrader, type TJudge } from "./index";

const evalCase: TEvalCase = {
	id: "case-1",
	vars: { question: "Berapa lama refund diproses?" },
	expected: { category: "billing", citations: ["KB-12"], allowed: ["KB-12", "KB-31"] },
	tags: [],
};

const noJudge: TJudge = async () => null;

const grade = (
	config: TGraderConfig,
	output: string,
	judge: TJudge = noJudge,
): ReturnType<ReturnType<typeof buildGrader>> => buildGrader(config)({ evalCase, output, judge });

describe("exact grader", () => {
	const config: TGraderConfig = {
		kind: GRADER_KIND.EXACT,
		weight: 1,
		expectedKey: "category",
		field: "category",
		caseSensitive: false,
	};

	it("compares a JSON field without regard to case or surrounding space", async () => {
		expect((await grade(config, '{"category":" Billing "}')).passed).toBe(true);
		expect(await grade(config, '{"category":"delivery"}')).toMatchObject({
			passed: false,
			note: GRADE_NOTE.MISMATCH,
		});
	});

	it("fails when the output is not JSON", async () => {
		expect((await grade(config, "Kategori billing")).score).toBe(0);
	});
});

describe("regex grader", () => {
	it("honours flags and the expected direction", async () => {
		const polite: TGraderConfig = {
			kind: GRADER_KIND.REGEX,
			weight: 1,
			pattern: "^terima kasih",
			flags: "i",
			expectMatch: true,
		};
		const noApology: TGraderConfig = {
			kind: GRADER_KIND.REGEX,
			weight: 1,
			pattern: "maaf",
			flags: "",
			expectMatch: false,
		};
		expect((await grade(polite, "Terima kasih, berikut jawabannya.")).passed).toBe(true);
		expect((await grade(noApology, "Mohon maaf, data belum ada.")).passed).toBe(false);
	});
});

describe("json schema grader", () => {
	const config: TGraderConfig = {
		kind: GRADER_KIND.JSON_SCHEMA,
		weight: 1,
		schema: {
			type: "object",
			required: ["category"],
			properties: { category: { enum: ["billing", "delivery"] } },
			additionalProperties: false,
		},
	};

	it("accepts valid JSON, including a single fenced block", async () => {
		expect((await grade(config, '{"category":"billing"}')).note).toBe(GRADE_NOTE.SCHEMA_VALID);
		expect((await grade(config, '```json\n{"category":"delivery"}\n```')).passed).toBe(true);
	});

	it("separates invalid JSON from JSON that breaks the schema", async () => {
		expect((await grade(config, 'Hasilnya: {"category":"billing"}')).note).toBe(GRADE_NOTE.INVALID_JSON);
		const broken = await grade(config, '{"category":"refund","extra":1}');
		expect(broken.note).toBe(GRADE_NOTE.SCHEMA_INVALID);
		expect(broken.detail.length).toBeGreaterThan(0);
	});
});

describe("citation grader", () => {
	const config: TGraderConfig = {
		kind: GRADER_KIND.CITATION,
		weight: 1,
		pattern: "\\[(KB-\\d+)\\]",
		requiredKey: "citations",
		allowedKey: "allowed",
	};

	it("scores required, missing and unknown sources", async () => {
		expect(await grade(config, "Refund 3 sampai 5 hari [KB-12] [KB-31].")).toMatchObject({
			passed: true,
			score: 1,
		});
		expect(await grade(config, "Refund 3 sampai 5 hari.")).toMatchObject({
			score: 0,
			note: GRADE_NOTE.CITATIONS_MISSING,
		});
		expect(await grade(config, "Refund 3 hari [KB-12] [KB-99].")).toMatchObject({
			score: 0.5,
			passed: false,
			note: GRADE_NOTE.CITATIONS_UNKNOWN,
		});
	});
});

describe("llm judge grader", () => {
	const config: TGraderConfig = {
		kind: GRADER_KIND.LLM_JUDGE,
		weight: 1,
		rubric: "Jawaban benar dan menyertakan sumber.",
		questionVar: "question",
		passScore: 4,
	};

	it("normalises a 1 to 5 score and passes the question to the judge", async () => {
		const seen: Array<string> = [];
		const judge: TJudge = async (_rubric, question) => {
			seen.push(question);
			return { score: 4, reason: "tepat" };
		};
		expect(await grade(config, "Jawaban", judge)).toMatchObject({ score: 0.75, passed: true });
		expect(seen).toEqual(["Berapa lama refund diproses?"]);
	});

	it("gives zero when the judge answer cannot be parsed", async () => {
		expect(await grade(config, "Jawaban")).toMatchObject({ score: 0, note: GRADE_NOTE.JUDGE_UNPARSEABLE });
	});
});
