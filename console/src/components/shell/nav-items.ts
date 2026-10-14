import {
	FileText,
	FlaskConical,
	KeyRound,
	LayoutDashboard,
	type LucideIcon,
	Route,
	ScrollText,
	ShieldCheck,
} from "lucide-react";
import { NAV_MESSAGE } from "../../messages/common/message";
import { ROUTE, SHORTCUT } from "../../shared/routes";

export type TNavItem = {
	to: string;
	label: string;
	icon: LucideIcon;
	shortcut: string;
};

export type TNavSection = {
	title: string;
	items: ReadonlyArray<TNavItem>;
};

export const NAV_SECTIONS: ReadonlyArray<TNavSection> = [
	{
		title: NAV_MESSAGE.SECTION_OPERATE,
		items: [
			{ to: ROUTE.OVERVIEW, label: NAV_MESSAGE.OVERVIEW, icon: LayoutDashboard, shortcut: SHORTCUT.OVERVIEW },
			{ to: ROUTE.REQUESTS, label: NAV_MESSAGE.REQUESTS, icon: ScrollText, shortcut: SHORTCUT.REQUESTS },
			{ to: ROUTE.KEYS, label: NAV_MESSAGE.KEYS, icon: KeyRound, shortcut: SHORTCUT.KEYS },
			{ to: ROUTE.ROUTING, label: NAV_MESSAGE.ROUTING, icon: Route, shortcut: SHORTCUT.ROUTING },
		],
	},
	{
		title: NAV_MESSAGE.SECTION_QUALITY,
		items: [
			{ to: ROUTE.EVALS, label: NAV_MESSAGE.EVALS, icon: FlaskConical, shortcut: SHORTCUT.EVALS },
			{ to: ROUTE.PROMPTS, label: NAV_MESSAGE.PROMPTS, icon: FileText, shortcut: SHORTCUT.PROMPTS },
			{ to: ROUTE.GUARD, label: NAV_MESSAGE.GUARD, icon: ShieldCheck, shortcut: SHORTCUT.GUARD },
		],
	},
];
