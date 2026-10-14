import {
	GRADER_KIND,
	SPAN_ATTR,
	SPAN_NAME,
	SPAN_STATUS,
	type TCaseResult,
	type TSampleResult,
} from "@lge/contracts";
import { A } from "@mobily/ts-belt";
import { describe, expect, it } from "vitest";
import { graderLabel, median, sortedCases } from "./eval-view";
import { countPlaceholders, SEGMENT, segmentPlaceholders } from "./placeholders";
import { describeSpan, piiChips, piiTotal } from "./request-view";
import { VIEW, viewState } from "./view-state";

describe("segmentPlaceholders", () => {
	it("splits guarded text into plain runs and placeholder runs", () => {
		const segments = segmentPlaceholders("Hubungi [PHONE_1] atau [EMAIL].");
		expect(segments).toEqual([
			{ kind: SEGMENT.TEXT, text: "Hubungi " },
			{ kind: SEGMENT.MASK, text: "[PHONE_1]" },
			{ kind: SEGMENT.TEXT, text: " atau " },
			{ kind: SEGMENT.MASK, text: "[EMAIL]" },
			{ kind: SEGMENT.TEXT, text: "." },
		]);
		expect(countPlaceholders("[NIK_1] [NIK_2] [UNKNOWN_1]")).toBe(2);
	});
});

describe("piiChips", () => {
	it("orders kinds by count and ignores unknown kinds and zero counts", () => {
		const chips = piiChips({ phone: 1, nik: 2, email: 0, passport: 3 });
		expect(A.map(chips, (chip) => chip.label)).toEqual(["NIK", "Phone"]);
		expect(piiTotal({ phone: 1, nik: 2 })).toBe(3);
	});
});

describe("describeSpan", () => {
	it("explains a provider attempt with its outcome", () => {
		const text = describeSpan({
			spanId: "a",
			parentSpanId: "r",
			name: `${SPAN_NAME.CHAT_PREFIX}sim-fast`,
			startMs: 0,
			endMs: 120,
			status: SPAN_STATUS.ERROR,
			attributes: {
				[SPAN_ATTR.PROVIDER_ID]: "openai-sim",
				[SPAN_ATTR.ATTEMPT]: 2,
				[SPAN_ATTR.OUTCOME]: "rate_limited",
			},
		});
		expect(text).toBe("openai-sim, attempt 2: Rate limited");
	});
});

describe("viewState", () => {
	it("maps query results to loading, error, empty and ready", () => {
		const isEmpty = (items: ReadonlyArray<number>): boolean => items.length === 0;
		expect(viewState({ data: undefined, isError: false, error: null }, isEmpty).kind).toBe(VIEW.LOADING);
		expect(viewState({ data: undefined, isError: true, error: new Error("x") }, isEmpty).kind).toBe(
			VIEW.ERROR,
		);
		expect(viewState({ data: [], isError: false, error: null }, isEmpty).kind).toBe(VIEW.EMPTY);
		expect(viewState({ data: [1], isError: true, error: null, isPlaceholderData: true }, isEmpty)).toEqual({
			kind: VIEW.READY,
			data: [1],
			stale: true,
		});
	});
});

const sample = (score: number): TSampleResult => ({
	output: "",
	score,
	grades: [],
	latencyMs: 100,
	costMicroIdr: 0,
	errorCode: null,
});

const caseResult = (caseId: string, before: number, after: number): TCaseResult => ({
	caseId,
	baseline: sample(before),
	candidate: sample(after),
	diff: after - before,
});

describe("eval view helpers", () => {
	it("sorts cases by the size of the change, then by id", () => {
		const order = sortedCases([caseResult("b", 1, 1), caseResult("c", 1, 0.5), caseResult("a", 0, 1)]);
		expect(A.map(order, (result) => result.caseId)).toEqual(["a", "c", "b"]);
	});

	it("takes the middle value or the mean of the two middle values", () => {
		expect(median([5, 1, 3])).toBe(3);
		expect(median([4, 1, 3, 2])).toBe(2.5);
		expect(median([])).toBeNull();
	});

	it("names exact-match graders by the field they check", () => {
		const diff = { mean: 0, low: 0, high: 0 };
		expect(
			graderLabel({ kind: GRADER_KIND.EXACT, subject: "category", baselineMean: 1, candidateMean: 1, diff }),
		).toBe("Exact match, category");
		expect(
			graderLabel({ kind: GRADER_KIND.CITATION, subject: null, baselineMean: 1, candidateMean: 1, diff }),
		).toBe("Citations");
	});
});
