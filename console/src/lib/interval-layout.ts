import { A } from "@mobily/ts-belt";

export type TIntervalRow = {
	key: string;
	label: string;
	mean: number;
	low: number;
	high: number;
	emphasis: boolean;
};

export type TIntervalLayout = {
	compact: boolean;
	toX: (value: number) => number;
	zeroX: number;
	marginX: number;
	ticks: ReadonlyArray<{ value: number; x: number }>;
	rowY: (index: number) => number;
	height: number;
	axisBottom: number;
	plot: { left: number; width: number };
};

const WIDE = { left: 156, right: 172, row: 34, anchor: 0.5 } as const;
const COMPACT = { left: 16, right: 16, row: 52, anchor: 0.68 } as const;
const COMPACT_BELOW_PX = 600;
const TOP = 24;
const BOTTOM = 26;
const PADDING = 1.15;
const TICK_COUNT = 4;

export const layoutIntervals = (
	rows: ReadonlyArray<TIntervalRow>,
	margin: number,
	width: number,
): TIntervalLayout => {
	const compact = width < COMPACT_BELOW_PX;
	const frame = compact ? COMPACT : WIDE;
	const extent =
		A.reduce(rows, margin, (max, row) =>
			Math.max(max, Math.abs(row.low), Math.abs(row.high), Math.abs(row.mean)),
		) * PADDING;
	const plot = { left: frame.left, width: Math.max(1, width - frame.left - frame.right) };
	const toX = (value: number): number => plot.left + ((value + extent) / (2 * extent)) * plot.width;
	const step = (2 * extent) / TICK_COUNT;
	const height = TOP + A.length(rows) * frame.row + BOTTOM;
	return {
		compact,
		toX,
		zeroX: toX(0),
		marginX: toX(-margin),
		ticks: A.makeWithIndex(TICK_COUNT + 1, (index) => {
			const value = -extent + index * step;
			return { value, x: toX(value) };
		}),
		rowY: (index: number): number => TOP + index * frame.row + frame.row * frame.anchor,
		height,
		axisBottom: height - BOTTOM,
		plot,
	};
};
