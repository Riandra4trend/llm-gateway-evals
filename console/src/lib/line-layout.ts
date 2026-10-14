import { A, G } from "@mobily/ts-belt";
import { labelStep, linePath, scaleLinear, tickValues } from "./chart-geometry";

export type TLineSeries = {
	key: string;
	label: string;
	stroke: string;
	dot: string;
	swatch: string;
	values: ReadonlyArray<number | null>;
};

export type TLineMark = {
	key: string;
	label: string;
	path: string;
	stroke: string;
	dot: string;
	end: { x: number; y: number } | null;
	labelY: number | null;
};

export type TLineLayout = {
	lines: ReadonlyArray<TLineMark>;
	ticks: ReadonlyArray<{ value: number; y: number }>;
	labels: ReadonlyArray<{ x: number; text: string }>;
	xs: ReadonlyArray<number>;
	band: number;
	plot: { left: number; top: number; width: number; height: number };
};

export const LINE_MARGIN = { left: 52, right: 40, top: 10, bottom: 22 } as const;
const TICK_COUNT = 4;
const LABEL_GAP = 11;

type TLabelSlot = {
	key: string;
	y: number;
};

export const spreadLabels = (marks: ReadonlyArray<TLineMark>): ReadonlyArray<TLineMark> => {
	const ordered = A.sort(
		A.filter(marks, (mark) => mark.end !== null),
		(left, right) => (left.end?.y ?? 0) - (right.end?.y ?? 0),
	);
	const slots = A.reduce(ordered, [] as ReadonlyArray<TLabelSlot>, (placed, mark) => {
		const previous = A.last(placed);
		const y = mark.end?.y ?? 0;
		return [
			...placed,
			{ key: mark.key, y: G.isNullable(previous) ? y : Math.max(y, previous.y + LABEL_GAP) },
		];
	});
	return A.map(marks, (mark) => ({
		...mark,
		labelY: A.find(slots, (slot) => slot.key === mark.key)?.y ?? null,
	}));
};

export const layoutLines = (
	series: ReadonlyArray<TLineSeries>,
	xLabels: ReadonlyArray<string>,
	width: number,
	height: number,
	labelEvery: number,
): TLineLayout => {
	const plot = {
		left: LINE_MARGIN.left,
		top: LINE_MARGIN.top,
		width: Math.max(1, width - LINE_MARGIN.left - LINE_MARGIN.right),
		height: Math.max(1, height - LINE_MARGIN.top - LINE_MARGIN.bottom),
	};
	const count = Math.max(1, A.length(xLabels));
	const band = plot.width / count;
	const xs = A.makeWithIndex(count, (index) => plot.left + index * band + band / 2);
	const max = A.reduce(series, 0, (top, entry) =>
		A.reduce(entry.values, top, (inner, value) => (value === null ? inner : Math.max(inner, value))),
	);
	const ticks = tickValues(max, TICK_COUNT);
	const toHeight = scaleLinear(A.last(ticks) ?? 1, plot.height);
	const baseline = plot.top + plot.height;
	const lines = A.map(series, (entry): TLineMark => {
		const points = A.mapWithIndex(entry.values, (index, value): readonly [number, number] | null =>
			value === null ? null : [A.get(xs, index) ?? 0, baseline - toHeight(value)],
		);
		const last = A.last(A.filter(points, (point) => point !== null));
		return {
			key: entry.key,
			label: entry.label,
			path: linePath(points),
			stroke: entry.stroke,
			dot: entry.dot,
			end: last === null || last === undefined ? null : { x: last[0], y: last[1] },
			labelY: null,
		};
	});
	return {
		lines: spreadLabels(lines),
		ticks: A.map(ticks, (value) => ({ value, y: baseline - toHeight(value) })),
		labels: A.filterWithIndex(
			A.mapWithIndex(xLabels, (index, text) => ({ x: A.get(xs, index) ?? 0, text })),
			(index) => index % labelStep(labelEvery, count, plot.width) === 0,
		),
		xs,
		band,
		plot,
	};
};
