import type { TSpan } from "@lge/contracts";
import { A } from "@mobily/ts-belt";
import type { FC, ReactElement } from "react";
import { formatDuration } from "../../lib/format";
import { layoutTrace } from "../../lib/trace-layout";
import { cn } from "../ui/cn";

export type TTraceWaterfallProps = {
	caption: string;
	spans: ReadonlyArray<TSpan>;
	describe: (span: TSpan) => string;
};

const INDENT_REM = 0.9;

export const TraceWaterfall: FC<TTraceWaterfallProps> = (props): ReactElement => (
	<ol aria-label={props.caption} className="space-y-1">
		{A.map(layoutTrace(props.spans), (row) => (
			<li
				key={row.span.spanId}
				className="grid grid-cols-[minmax(0,15rem)_1fr_4.5rem] items-center gap-2 text-xs"
			>
				<div className="min-w-0" style={{ paddingLeft: `${row.depth * INDENT_REM}rem` }}>
					<p className="truncate font-mono text-[11px] text-ink" title={row.span.name}>
						{row.span.name}
					</p>
					<p className="truncate text-[10px] text-ink-3">{props.describe(row.span)}</p>
				</div>
				<div className="relative h-3 rounded-sm bg-panel-muted">
					<div
						className={cn("absolute inset-y-0 rounded-sm", row.tone)}
						style={{ left: `${row.offsetRatio * 100}%`, width: `${row.widthRatio * 100}%` }}
					/>
				</div>
				<span className="tabular text-right text-[11px] text-ink-2">
					{formatDuration(row.span.endMs - row.span.startMs)}
				</span>
			</li>
		))}
	</ol>
);
