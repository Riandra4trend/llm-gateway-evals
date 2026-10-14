import type { FC, ReactElement, ReactNode } from "react";
import { cn } from "./cn";

export type TPanelProps = {
	title?: string;
	subtitle?: string;
	actions?: ReactNode;
	children: ReactNode;
	className?: string;
	flush?: boolean;
};

export const Panel: FC<TPanelProps> = (props): ReactElement => (
	<section className={cn("min-w-0 rounded-lg border border-line bg-panel shadow-panel", props.className)}>
		{props.title === undefined ? null : (
			<header className="flex flex-wrap items-start justify-between gap-2 border-b border-line px-4 py-3">
				<div className="min-w-0">
					<h2 className="text-[13px] font-semibold text-ink">{props.title}</h2>
					{props.subtitle === undefined ? null : (
						<p className="mt-0.5 text-xs text-ink-3">{props.subtitle}</p>
					)}
				</div>
				{props.actions}
			</header>
		)}
		<div className={props.flush ? "" : "p-4"}>{props.children}</div>
	</section>
);

export type TPageHeaderProps = {
	title: string;
	subtitle: string;
	actions?: ReactNode;
};

export const PageHeader: FC<TPageHeaderProps> = (props): ReactElement => (
	<div className="mb-4 flex flex-wrap items-end justify-between gap-3">
		<div className="min-w-0">
			<h1 className="text-xl font-semibold tracking-tight text-ink">{props.title}</h1>
			<p className="mt-1 max-w-3xl text-[13px] text-ink-2">{props.subtitle}</p>
		</div>
		{props.actions === undefined ? null : (
			<div className="flex flex-wrap items-center gap-2">{props.actions}</div>
		)}
	</div>
);
