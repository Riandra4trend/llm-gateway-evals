import { A } from "@mobily/ts-belt";
import type { FC, ReactElement } from "react";
import { useElementWidth } from "../../hooks/use-chart";
import { fill, formatSigned } from "../../lib/format";
import { layoutIntervals, type TIntervalRow } from "../../lib/interval-layout";
import { COMMON_MESSAGE } from "../../messages/common/message";
import { ScreenReaderTable } from "./chart-parts";

export type TIntervalChartProps = {
	caption: string;
	rows: ReadonlyArray<TIntervalRow>;
	margin: number;
	marginLabel: string;
	zeroLabel: string;
	intervalLabel: string;
};

const DOT = 4;
const RING = 2;
const TICK_DIGITS = 2;
const LABEL_GAP = 12;
const COMPACT_LIFT = 14;
const ANCHOR = { START: "start", END: "end" } as const;

const rangeText = (row: TIntervalRow): string =>
	fill(COMMON_MESSAGE.INTERVAL_RANGE, { low: formatSigned(row.low), high: formatSigned(row.high) });

export const IntervalChart: FC<TIntervalChartProps> = (props): ReactElement => {
	const { ref, width } = useElementWidth<HTMLDivElement>();
	const layout = layoutIntervals(props.rows, props.margin, width);
	const right = layout.plot.left + layout.plot.width;
	return (
		<div ref={ref}>
			<svg width={width} height={layout.height} role="img" aria-label={props.caption}>
				{A.map(layout.ticks, (tick) => (
					<text
						key={tick.value}
						x={tick.x}
						y={layout.height - 8}
						textAnchor="middle"
						className="tabular fill-ink-3 text-[10px]"
					>
						{formatSigned(tick.value, TICK_DIGITS)}
					</text>
				))}
				<line
					x1={layout.zeroX}
					x2={layout.zeroX}
					y1={6}
					y2={layout.axisBottom}
					className="stroke-axis"
					strokeWidth={1}
				/>
				<text x={layout.zeroX + 4} y={12} textAnchor={ANCHOR.START} className="fill-ink-3 text-[10px]">
					{props.zeroLabel}
				</text>
				<line
					x1={layout.marginX}
					x2={layout.marginX}
					y1={6}
					y2={layout.axisBottom}
					className="stroke-warn"
					strokeWidth={1}
				/>
				<text x={layout.marginX - 4} y={12} textAnchor={ANCHOR.END} className="fill-warn-ink text-[10px]">
					{fill(COMMON_MESSAGE.LABEL_VALUE, {
						label: props.marginLabel,
						value: formatSigned(-props.margin, TICK_DIGITS),
					})}
				</text>
				{A.mapWithIndex(props.rows, (index, row) => {
					const y = layout.rowY(index);
					const textY = layout.compact ? y - COMPACT_LIFT : y + 4;
					return (
						<g key={row.key}>
							<text
								x={layout.compact ? layout.plot.left : layout.plot.left - LABEL_GAP}
								y={textY}
								textAnchor={layout.compact ? ANCHOR.START : ANCHOR.END}
								className={row.emphasis ? "fill-ink text-[12px] font-semibold" : "fill-ink-2 text-[11px]"}
							>
								{row.label}
							</text>
							<line
								x1={layout.toX(row.low)}
								x2={layout.toX(row.high)}
								y1={y}
								y2={y}
								className="stroke-data-1"
								strokeWidth={row.emphasis ? 3 : 2}
								strokeLinecap="round"
							/>
							<circle cx={layout.toX(row.mean)} cy={y} r={DOT + RING} className="fill-panel" />
							<circle cx={layout.toX(row.mean)} cy={y} r={DOT} className="fill-data-1" />
							<text
								x={layout.compact ? right : right + LABEL_GAP}
								y={textY}
								textAnchor={layout.compact ? ANCHOR.END : ANCHOR.START}
								className="tabular fill-ink-2 text-[11px]"
							>
								<tspan className="fill-ink font-semibold">{formatSigned(row.mean)}</tspan>
								{rangeText(row)}
							</text>
						</g>
					);
				})}
			</svg>
			<ScreenReaderTable
				caption={props.caption}
				columns={["", props.intervalLabel]}
				rows={A.map(props.rows, (row) => [row.label, formatSigned(row.mean) + rangeText(row)])}
			/>
		</div>
	);
};
