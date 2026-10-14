import type { FC, ReactElement, ReactNode } from "react";
import { cn } from "./cn";

export type TKpiTileProps = {
	label: string;
	value: string;
	note?: ReactNode;
	className?: string;
	children?: ReactNode;
};

export const KpiTile: FC<TKpiTileProps> = (props): ReactElement => (
	<div
		className={cn("min-w-0 rounded-lg border border-line bg-panel px-4 py-3 shadow-panel", props.className)}
	>
		<p className="truncate text-xs text-ink-3">{props.label}</p>
		<p className="mt-1 truncate text-[22px] font-semibold leading-tight tracking-tight text-ink">
			{props.value}
		</p>
		{props.children}
		{props.note === undefined ? null : <p className="mt-1 truncate text-[11px] text-ink-3">{props.note}</p>}
	</div>
);
