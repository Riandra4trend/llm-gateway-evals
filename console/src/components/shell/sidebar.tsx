import { A } from "@mobily/ts-belt";
import type { FC, ReactElement } from "react";
import { NavLink } from "react-router";
import { COMMON_MESSAGE } from "../../messages/common/message";
import { ROUTE, SHORTCUT } from "../../shared/routes";
import { cn } from "../ui/cn";
import { NAV_SECTIONS } from "./nav-items";

export type TSidebarProps = {
	onNavigate: () => void;
	version: string;
};

export const Sidebar: FC<TSidebarProps> = (props): ReactElement => (
	<nav aria-label={COMMON_MESSAGE.PRODUCT} className="flex h-full flex-col gap-5 px-3 py-4">
		<div className="flex items-center gap-2.5 px-2">
			<img src="/favicon.svg" alt="" className="size-7" />
			<div className="leading-tight">
				<p className="text-[13px] font-semibold text-ink">{COMMON_MESSAGE.PRODUCT}</p>
				<p className="text-[11px] text-ink-3">{COMMON_MESSAGE.PRODUCT_SUBTITLE}</p>
			</div>
		</div>
		{A.map(NAV_SECTIONS, (section) => (
			<div key={section.title}>
				<p className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-ink-3">
					{section.title}
				</p>
				<ul className="space-y-0.5">
					{A.map(section.items, (item) => (
						<li key={item.to}>
							<NavLink
								to={item.to}
								end={item.to === ROUTE.OVERVIEW}
								onClick={props.onNavigate}
								className={({ isActive }) =>
									cn(
										"group flex h-8 items-center gap-2.5 rounded-md px-2 text-[13px] transition-colors",
										isActive
											? "bg-panel-muted font-medium text-ink shadow-[inset_2px_0_0_var(--lge-focus)]"
											: "text-ink-2 hover:bg-panel-muted hover:text-ink",
									)
								}
							>
								<item.icon size={16} aria-hidden />
								<span className="flex-1">{item.label}</span>
								<kbd className="hidden font-mono text-[10px] text-ink-3 group-hover:inline">
									{SHORTCUT.PREFIX} {item.shortcut}
								</kbd>
							</NavLink>
						</li>
					))}
				</ul>
			</div>
		))}
		<p className="mt-auto px-2 font-mono text-[10px] text-ink-3">
			{COMMON_MESSAGE.VERSION} {props.version}
		</p>
	</nav>
);
