import { A } from "@mobily/ts-belt";
import type { FC, ReactElement } from "react";
import { useElementWidth, useHoverIndex } from "../../hooks/use-chart";
import { layoutLines, type TLineSeries } from "../../lib/line-layout";
import { COMMON_MESSAGE } from "../../messages/common/message";
import { ChartTooltip, Legend, ScreenReaderTable, SERIES_SHAPE } from "./chart-parts";

export type TLineChartProps = {
	caption: string;
	series: ReadonlyArray<TLineSeries>;
	xLabels: ReadonlyArray<string>;
	xTitles: ReadonlyArray<string>;
	height: number;
	labelEvery: number;
	formatValue: (value: number) => string;
};

const DOT_RADIUS = 4;
const RING = 2;

export const LineChart: FC<TLineChartProps> = (props): ReactElement => {
	const { ref, width } = useElementWidth<HTMLDivElement>();
	const layout = layoutLines(props.series, props.xLabels, width, props.height, props.labelEvery);
	const hover = useHoverIndex(layout.plot.left, layout.band, A.length(props.xLabels));
	const hoverX = hover.index === null ? null : A.get(layout.xs, hover.index);
	return (
		<div className="space-y-2">
			<Legend
				items={A.map(props.series, (entry) => ({
					key: entry.key,
					label: entry.label,
					swatch: entry.swatch,
					shape: SERIES_SHAPE.LINE,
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
								{props.formatValue(tick.value)}
							</text>
						</g>
					))}
					{hoverX === null || hoverX === undefined ? null : (
						<line
							x1={hoverX}
							x2={hoverX}
							y1={layout.plot.top}
							y2={layout.plot.top + layout.plot.height}
							className="stroke-axis"
							strokeWidth={1}
						/>
					)}
					{A.map(layout.lines, (line) => (
						<g key={line.key}>
							<path
								d={line.path}
								className={line.stroke}
								fill="none"
								strokeWidth={2}
								strokeLinejoin="round"
								strokeLinecap="round"
							/>
							{line.end === null ? null : (
								<>
									<circle cx={line.end.x} cy={line.end.y} r={DOT_RADIUS + RING} className="fill-panel" />
									<circle cx={line.end.x} cy={line.end.y} r={DOT_RADIUS} className={line.dot} />
									<text
										x={line.end.x + 8}
										y={(line.labelY ?? line.end.y) + 3}
										className="fill-ink-2 text-[10px] font-medium"
									>
										{line.label}
									</text>
								</>
							)}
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
				{hover.index === null || hoverX === null || hoverX === undefined ? null : (
					<ChartTooltip
						title={A.get(props.xTitles, hover.index) ?? ""}
						left={hoverX}
						containerWidth={width}
						rows={A.map(props.series, (entry) => {
							const value = A.get(entry.values, hover.index ?? 0) ?? null;
							return {
								key: entry.key,
								label: entry.label,
								value: value === null ? COMMON_MESSAGE.NOT_SET : props.formatValue(value),
								swatch: entry.swatch,
							};
						})}
					/>
				)}
			</div>
			<ScreenReaderTable
				caption={props.caption}
				columns={["", ...A.map(props.series, (entry) => entry.label)]}
				rows={A.mapWithIndex(props.xTitles, (index, title) => [
					title,
					...A.map(props.series, (entry) => {
						const value = A.get(entry.values, index) ?? null;
						return value === null ? COMMON_MESSAGE.NOT_SET : props.formatValue(value);
					}),
				])}
			/>
		</div>
	);
};
