import { A } from "@mobily/ts-belt";
import type { FC, ReactElement } from "react";
import { useElementWidth, useHoverIndex } from "../../hooks/use-chart";
import { layoutStackedColumns, type TStackColumn, type TStackSeries } from "../../lib/stacked-layout";
import { ChartTooltip, Legend, ScreenReaderTable, SERIES_SHAPE } from "./chart-parts";

export type TStackedColumnsProps = {
	caption: string;
	series: ReadonlyArray<TStackSeries>;
	columns: ReadonlyArray<TStackColumn>;
	height: number;
	labelEvery: number;
	formatTick: (value: number) => string;
	formatValue: (value: number) => string;
	swatches: Readonly<Record<string, string>>;
};

export const StackedColumns: FC<TStackedColumnsProps> = (props): ReactElement => {
	const { ref, width } = useElementWidth<HTMLDivElement>();
	const layout = layoutStackedColumns(props.columns, props.series, width, props.height, props.labelEvery);
	const hover = useHoverIndex(layout.plot.left, layout.band, A.length(props.columns));
	const hovered = hover.index === null ? null : A.get(props.columns, hover.index);
	return (
		<div className="space-y-2">
			<Legend
				items={A.map(props.series, (entry) => ({
					key: entry.key,
					label: entry.label,
					swatch: props.swatches[entry.key] ?? "",
					shape: SERIES_SHAPE.BAR,
				}))}
			/>
			<div ref={ref} className="relative">
				<svg
					width={width}
					height={props.height}
					role="img"
					aria-label={props.caption}
					onPointerMove={hover.onPointerMove}
					onPointerLeave={hover.onPointerLeave}
				>
					{A.map(layout.ticks, (tick) => (
						<g key={tick.value}>
							<line
								x1={layout.plot.left}
								x2={layout.plot.left + layout.plot.width}
								y1={tick.y}
								y2={tick.y}
								className="stroke-grid"
								strokeWidth={1}
							/>
							<text
								x={layout.plot.left - 6}
								y={tick.y + 3}
								textAnchor="end"
								className="tabular fill-ink-3 text-[10px]"
							>
								{props.formatTick(tick.value)}
							</text>
						</g>
					))}
					{hover.index === null ? null : (
						<rect
							x={layout.plot.left + hover.index * layout.band}
							y={layout.plot.top}
							width={layout.band}
							height={layout.plot.height}
							className="fill-panel-muted"
						/>
					)}
					{A.mapWithIndex(layout.bars, (index, bar) => (
						<g key={index}>
							{A.map(bar.segments, (segment) => (
								<path key={segment.key} d={segment.path} className={segment.fill} />
							))}
						</g>
					))}
					{A.map(layout.labels, (label) => (
						<text
							key={label.x}
							x={label.x}
							y={props.height - 6}
							textAnchor="middle"
							className="tabular fill-ink-3 text-[10px]"
						>
							{label.text}
						</text>
					))}
				</svg>
				{hovered === null || hovered === undefined || hover.index === null ? null : (
					<ChartTooltip
						title={hovered.title}
						left={layout.plot.left + (hover.index + 0.5) * layout.band}
						containerWidth={width}
						rows={A.map(A.reverse(props.series), (entry) => ({
							key: entry.key,
							label: entry.label,
							value: props.formatValue(hovered.values[entry.key] ?? 0),
							swatch: props.swatches[entry.key] ?? "",
						}))}
					/>
				)}
			</div>
			<ScreenReaderTable
				caption={props.caption}
				columns={["", ...A.map(props.series, (entry) => entry.label)]}
				rows={A.map(props.columns, (column) => [
					column.title,
					...A.map(props.series, (entry) => props.formatValue(column.values[entry.key] ?? 0)),
				])}
			/>
		</div>
	);
};
