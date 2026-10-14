import { useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { applyTheme, readTheme, writeSessionToken } from "../lib/storage";
import { ROUTE, SHORTCUT, THEME, type TTheme } from "../shared/routes";
import { type TShortcutMap, useGlobalShortcuts } from "./use-keyboard";

export type TShell = {
	theme: TTheme;
	toggleTheme: () => void;
	signOut: () => void;
	helpOpen: boolean;
	setHelpOpen: (open: boolean) => void;
	navOpen: boolean;
	setNavOpen: (open: boolean) => void;
};

export const SEARCH_INPUT_ID = "global-search";

export const useShell = (): TShell => {
	const navigate = useNavigate();
	const client = useQueryClient();
	const [theme, setTheme] = useState<TTheme>(readTheme());
	const [helpOpen, setHelpOpen] = useState(false);
	const [navOpen, setNavOpen] = useState(false);

	const toggleTheme = (): void => {
		const next = theme === THEME.DARK ? THEME.LIGHT : THEME.DARK;
		applyTheme(next);
		setTheme(next);
	};

	const signOut = (): void => {
		writeSessionToken(null);
		client.clear();
		void navigate(ROUTE.SIGN_IN);
	};

	const sequences: TShortcutMap = useMemo(
		() => ({
			[SHORTCUT.OVERVIEW]: () => void navigate(ROUTE.OVERVIEW),
			[SHORTCUT.REQUESTS]: () => void navigate(ROUTE.REQUESTS),
			[SHORTCUT.KEYS]: () => void navigate(ROUTE.KEYS),
			[SHORTCUT.ROUTING]: () => void navigate(ROUTE.ROUTING),
			[SHORTCUT.EVALS]: () => void navigate(ROUTE.EVALS),
			[SHORTCUT.PROMPTS]: () => void navigate(ROUTE.PROMPTS),
			[SHORTCUT.GUARD]: () => void navigate(ROUTE.GUARD),
		}),
		[navigate],
	);

	const singles: TShortcutMap = useMemo(
		() => ({
			[SHORTCUT.THEME]: () => {
				const next = readTheme() === THEME.DARK ? THEME.LIGHT : THEME.DARK;
				applyTheme(next);
				setTheme(next);
			},
			[SHORTCUT.HELP]: () => setHelpOpen(true),
			[SHORTCUT.SEARCH]: () => document.getElementById(SEARCH_INPUT_ID)?.focus(),
		}),
		[],
	);

	useGlobalShortcuts(sequences, singles);

	return { theme, toggleTheme, signOut, helpOpen, setHelpOpen, navOpen, setNavOpen };
};
