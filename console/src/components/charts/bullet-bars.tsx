import { A } from "@mobily/ts-belt";
import type { FC, ReactElement } from "react";
import { cn } from "../ui/cn";
import { meterTone } from "../ui/meter";

export type TBulletRow = {
	key: string;
	label: string;
	value: number;
	target: number;
	valueText: string;
	targetText: string;
};

export type TBulletBarsProps = {
	caption: string;
	rows: ReadonlyArray<TBulletRow>;
	targetLabel: string;
};

export const BulletBars: FC<TBulletBarsProps> = (props): ReactElement => {
	const scale = Math.max(
		1,
		A.reduce(props.rows, 0, (max, row) => Math.max(max, row.value, row.target)),
	);
	return (
		<ul aria-label={props.caption} className="space-y-3">
			{A.map(props.rows, (row) => {
				const ratio = row.target === 0 ? 0 : row.value / row.target;
				return (
					<li
						key={row.key}
						className="grid grid-cols-[minmax(0,9rem)_1fr] items-center gap-3 sm:grid-cols-[minmax(0,11rem)_1fr]"
					>
						<span className="truncate text-xs text-ink-2" title={row.label}>
							{row.label}
						</span>
						<div className="min-w-0">
							<div className="relative h-3">
								<div className="absolute inset-y-1 left-0 right-0 rounded-full bg-panel-muted" />
								<div
									className={cn("absolute inset-y-0.5 left-0 rounded-r-[4px]", meterTone(ratio))}
									style={{ width: `${(row.value / scale) * 100}%` }}
								/>
								<div
									aria-hidden
									className="absolute -top-0.5 h-4 w-0.5 rounded-full bg-ink"
									style={{ left: `calc(${(row.target / scale) * 100}% - 1px)` }}
									title={`${props.targetLabel} ${row.targetText}`}
								/>
							</div>
							<p className="mt-1 text-[11px] text-ink-3">
								<span className="tabular font-medium text-ink">{row.valueText}</span> /{" "}
								<span className="tabular">{row.targetText}</span>
							</p>
						</div>
					</li>
				);
			})}
		</ul>
	);
};
