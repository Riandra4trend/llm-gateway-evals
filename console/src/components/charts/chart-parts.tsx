import { A } from "@mobily/ts-belt";
import type { FC, ReactElement } from "react";
import { cn } from "../ui/cn";

export const SERIES_SHAPE = {
	BAR: "bar",
	LINE: "line",
} as const;
export type TSeriesShape = (typeof SERIES_SHAPE)[keyof typeof SERIES_SHAPE];

export type TSeriesKey = {
	key: string;
	label: string;
	swatch: string;
	shape: TSeriesShape;
};

export type TLegendProps = {
	items: ReadonlyArray<TSeriesKey>;
};

export const Legend: FC<TLegendProps> = (props): ReactElement => (
	<ul className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-2">
		{A.map(props.items, (item) => (
			<li key={item.key} className="inline-flex items-center gap-1.5">
				<span
					aria-hidden
					className={cn(
						item.swatch,
						item.shape === SERIES_SHAPE.BAR ? "size-2.5 rounded-[2px]" : "h-0.5 w-3.5 rounded-full",
					)}
				/>
				{item.label}
			</li>
		))}
	</ul>
);

export type TTooltipRow = {
	key: string;
	label: string;
	value: string;
	swatch: string;
};

export type TChartTooltipProps = {
	title: string;
	rows: ReadonlyArray<TTooltipRow>;
	left: number;
	containerWidth: number;
};

const TOOLTIP_WIDTH = 188;
const TOOLTIP_OFFSET = 14;

export const ChartTooltip: FC<TChartTooltipProps> = (props): ReactElement => {
	const flip = props.left + TOOLTIP_OFFSET + TOOLTIP_WIDTH > props.containerWidth;
	return (
		<div
			role="status"
			className="pointer-events-none absolute top-1 z-10 rounded-md border border-line bg-panel-raised px-3 py-2 shadow-pop"
			style={{
				width: TOOLTIP_WIDTH,
				left: flip ? props.left - TOOLTIP_OFFSET - TOOLTIP_WIDTH : props.left + TOOLTIP_OFFSET,
			}}
		>
			<p className="text-[11px] font-medium text-ink-3">{props.title}</p>
			<ul className="mt-1 space-y-0.5">
				{A.map(props.rows, (row) => (
					<li key={row.key} className="flex items-center gap-2 text-xs">
						<span aria-hidden className={cn("h-0.5 w-3 shrink-0 rounded-full", row.swatch)} />
						<span className="tabular font-semibold text-ink">{row.value}</span>
						<span className="truncate text-ink-3">{row.label}</span>
					</li>
				))}
			</ul>
		</div>
	);
};

export type TDataTableProps = {
	caption: string;
	columns: ReadonlyArray<string>;
	rows: ReadonlyArray<ReadonlyArray<string>>;
};

export const ScreenReaderTable: FC<TDataTableProps> = (props): ReactElement => (
	<table className="sr-only">
		<caption>{props.caption}</caption>
		<thead>
			<tr>
				{A.map(props.columns, (column) => (
					<th key={column} scope="col">
						{column}
					</th>
				))}
			</tr>
		</thead>
		<tbody>
			{A.mapWithIndex(props.rows, (index, row) => (
				<tr key={index}>
					{A.mapWithIndex(row, (cellIndex, cell) => (
						<td key={cellIndex}>{cell}</td>
					))}
				</tr>
			))}
		</tbody>
	</table>
);
