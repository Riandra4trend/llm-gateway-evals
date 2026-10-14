import { A, D } from "@mobily/ts-belt";
import {
	DATA_END_RADIUS,
	labelStep,
	MAX_BAR_WIDTH,
	SURFACE_GAP,
	scaleLinear,
	tickValues,
	topRoundedBar,
} from "./chart-geometry";

export type TStackSeries = {
	key: string;
	label: string;
	fill: string;
};

export type TStackColumn = {
	label: string;
	title: string;
	values: Readonly<Record<string, number>>;
};

export type TStackSegment = {
	key: string;
	path: string;
	fill: string;
};

export type TStackBar = {
	x: number;
	width: number;
	segments: ReadonlyArray<TStackSegment>;
};

export type TStackLayout = {
	bars: ReadonlyArray<TStackBar>;
	ticks: ReadonlyArray<{ value: number; y: number }>;
	labels: ReadonlyArray<{ x: number; text: string }>;
	band: number;
	plot: { left: number; top: number; width: number; height: number };
};

export const STACK_MARGIN = { left: 40, right: 8, top: 8, bottom: 22 } as const;
const TICK_COUNT = 4;
const BAR_SHARE = 0.68;

const totalOf = (column: TStackColumn): number =>
	A.reduce(D.values(column.values), 0, (sum, value) => sum + value);

export const layoutStackedColumns = (
	columns: ReadonlyArray<TStackColumn>,
	series: ReadonlyArray<TStackSeries>,
	width: number,
	height: number,
	labelEvery: number,
): TStackLayout => {
	const plot = {
		left: STACK_MARGIN.left,
		top: STACK_MARGIN.top,
		width: Math.max(1, width - STACK_MARGIN.left - STACK_MARGIN.right),
		height: Math.max(1, height - STACK_MARGIN.top - STACK_MARGIN.bottom),
	};
	const ticks = tickValues(
		A.reduce(columns, 0, (max, column) => Math.max(max, totalOf(column))),
		TICK_COUNT,
	);
	const top = A.last(ticks) ?? 1;
	const toHeight = scaleLinear(top, plot.height);
	const band = plot.width / Math.max(1, A.length(columns));
	const barWidth = Math.min(MAX_BAR_WIDTH, band * BAR_SHARE);
	const baseline = plot.top + plot.height;
	const bars = A.mapWithIndex(columns, (index, column) => {
		const x = plot.left + index * band + (band - barWidth) / 2;
		const visible = A.filter(series, (entry) => (column.values[entry.key] ?? 0) > 0);
		const lastKey = A.last(visible)?.key;
		const stacked = A.reduce(
			visible,
			{ offset: 0, segments: [] as ReadonlyArray<TStackSegment> },
			(state, entry) => {
				const value = column.values[entry.key] ?? 0;
				const isTop = entry.key === lastKey;
				const raw = toHeight(value);
				const segmentHeight = Math.max(1, isTop ? raw : raw - SURFACE_GAP);
				const y = baseline - state.offset - raw;
				const path = isTop
					? topRoundedBar(x, y, barWidth, segmentHeight, DATA_END_RADIUS)
					: `M${x},${y + SURFACE_GAP} h${barWidth} v${segmentHeight} h${-barWidth} Z`;
				return {
					offset: state.offset + raw,
					segments: [...state.segments, { key: entry.key, path, fill: entry.fill }],
				};
			},
		);
		return { x, width: barWidth, segments: stacked.segments };
	});
	return {
		bars,
		ticks: A.map(ticks, (value) => ({ value, y: baseline - toHeight(value) })),
		labels: A.filterWithIndex(
			A.mapWithIndex(columns, (index, column) => ({
				x: plot.left + index * band + band / 2,
				text: column.label,
			})),
			(index) => index % labelStep(labelEvery, A.length(columns), plot.width) === 0,
		),
		band,
		plot,
	};
};
