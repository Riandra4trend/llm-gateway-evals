import { SPAN_STATUS, type TSpan } from "@lge/contracts";
import { A } from "@mobily/ts-belt";
import { match } from "ts-pattern";

export type TTraceRow = {
	span: TSpan;
	depth: number;
	offsetRatio: number;
	widthRatio: number;
	tone: string;
};

const MIN_WIDTH_RATIO = 0.004;

const toneOf = (span: TSpan): string =>
	match(span.status)
		.with(SPAN_STATUS.OK, () => "bg-data-1")
		.with(SPAN_STATUS.ERROR, () => "bg-data-fail")
		.with(SPAN_STATUS.UNSET, () => "bg-data-context")
		.exhaustive();

const depthOf = (span: TSpan, byId: ReadonlyMap<string, TSpan>, guard = 0): number => {
	const parent = span.parentSpanId === null ? undefined : byId.get(span.parentSpanId);
	return parent === undefined || guard > 8 ? 0 : 1 + depthOf(parent, byId, guard + 1);
};

const ordered = (spans: ReadonlyArray<TSpan>, parentId: string | null): ReadonlyArray<TSpan> =>
	A.flat(
		A.map(
			A.filter(spans, (span) => span.parentSpanId === parentId),
			(span) => [span, ...ordered(spans, span.spanId)],
		),
	);

export const layoutTrace = (spans: ReadonlyArray<TSpan>): ReadonlyArray<TTraceRow> => {
	if (A.isEmpty(spans)) {
		return [];
	}
	const byId = new Map(A.map(spans, (span): [string, TSpan] => [span.spanId, span]));
	const roots = A.filter(spans, (span) => span.parentSpanId === null || !byId.has(span.parentSpanId));
	const sequence = A.flat(A.map(roots, (root) => [root, ...ordered(spans, root.spanId)]));
	const start = A.reduce(spans, Number.POSITIVE_INFINITY, (min, span) => Math.min(min, span.startMs));
	const end = A.reduce(spans, 0, (max, span) => Math.max(max, span.endMs));
	const total = Math.max(1, end - start);
	return A.map(sequence, (span) => ({
		span,
		depth: depthOf(span, byId),
		offsetRatio: (span.startMs - start) / total,
		widthRatio: Math.max(MIN_WIDTH_RATIO, (span.endMs - span.startMs) / total),
		tone: toneOf(span),
	}));
};
