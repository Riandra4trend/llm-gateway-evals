import type {
	TCaseResult,
	TEvalReport,
	TEvalSummary,
	TGraderComparison,
	TSampleResult,
} from "@lge/contracts";
import { A } from "@mobily/ts-belt";
import { match } from "ts-pattern";
import { EVALS_MESSAGE } from "../messages/evals/message";
import { GRADER_LABEL } from "../messages/labels/message";
import { fill } from "./format";
import type { TIntervalRow } from "./interval-layout";

export type TVariantTotals = {
	costMicro: number;
	medianLatencyMs: number | null;
};

const OVERALL_KEY = "overall";
const HALF = 2;

export const graderLabel = (grader: TGraderComparison): string =>
	grader.subject === null
		? GRADER_LABEL[grader.kind]
		: fill(EVALS_MESSAGE.GRADER_SUBJECT, { grader: GRADER_LABEL[grader.kind], subject: grader.subject });

export const intervalRows = (report: TEvalReport): ReadonlyArray<TIntervalRow> => [
	{ key: OVERALL_KEY, label: EVALS_MESSAGE.OVERALL, ...report.comparison.diff, emphasis: true },
	...A.mapWithIndex(report.graders, (index, grader) => ({
		key: `${grader.kind}-${index}`,
		label: graderLabel(grader),
		...grader.diff,
		emphasis: false,
	})),
];

export const sortedCases = (cases: ReadonlyArray<TCaseResult>): ReadonlyArray<TCaseResult> =>
	A.sort(
		cases,
		(left, right) => Math.abs(right.diff) - Math.abs(left.diff) || left.caseId.localeCompare(right.caseId),
	);

export const median = (values: ReadonlyArray<number>): number | null => {
	const sorted = A.sort(values, (left, right) => left - right);
	const middle = Math.floor(A.length(sorted) / HALF);
	return match(A.length(sorted))
		.with(0, () => null)
		.when(
			(count) => count % HALF === 1,
			() => sorted[middle] ?? null,
		)
		.otherwise(() => ((sorted[middle - 1] ?? 0) + (sorted[middle] ?? 0)) / HALF);
};

export const variantTotals = (
	cases: ReadonlyArray<TCaseResult>,
	pick: (result: TCaseResult) => TSampleResult,
): TVariantTotals => ({
	costMicro: A.reduce(cases, 0, (sum, result) => sum + pick(result).costMicroIdr),
	medianLatencyMs: median(A.map(cases, (result) => pick(result).latencyMs)),
});

export const sharedExtent = (runs: ReadonlyArray<TEvalSummary>): number =>
	A.reduce(runs, 0, (max, run) =>
		Math.max(max, run.margin, Math.abs(run.comparison.diff.low), Math.abs(run.comparison.diff.high)),
	);
