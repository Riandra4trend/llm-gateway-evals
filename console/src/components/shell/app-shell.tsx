import type { FC, ReactElement } from "react";
import { Navigate, Outlet } from "react-router";
import { useShell } from "../../hooks/use-shell";
import { useHealth } from "../../hooks/use-traffic";
import { readSessionToken } from "../../lib/storage";
import { ROUTE } from "../../shared/routes";
import { cn } from "../ui/cn";
import { ShortcutsDialog } from "./shortcuts-dialog";
import { Sidebar } from "./sidebar";
import { TopBar } from "./top-bar";

const ShellLayout: FC = (): ReactElement => {
	const shell = useShell();
	const health = useHealth();
	const version = health.data?.version ?? __APP_VERSION__;
	return (
		<div className="flex min-h-screen bg-bg">
			<aside className="sticky top-0 hidden h-screen w-60 shrink-0 border-r border-line bg-panel lg:block">
				<Sidebar version={version} onNavigate={() => undefined} />
			</aside>
			<div
				className={cn(
					"fixed inset-0 z-40 bg-[var(--lge-overlay)] lg:hidden",
					shell.navOpen ? "block" : "hidden",
				)}
				onClick={() => shell.setNavOpen(false)}
				aria-hidden
			/>
			<aside
				className={cn(
					"fixed inset-y-0 left-0 z-50 w-64 border-r border-line bg-panel transition-transform lg:hidden",
					shell.navOpen ? "translate-x-0" : "-translate-x-full",
				)}
			>
				<Sidebar version={version} onNavigate={() => shell.setNavOpen(false)} />
			</aside>
			<div className="flex min-w-0 flex-1 flex-col">
				<TopBar
					health={health.data}
					theme={shell.theme}
					onToggleTheme={shell.toggleTheme}
					onHelp={() => shell.setHelpOpen(true)}
					onSignOut={shell.signOut}
					onMenu={() => shell.setNavOpen(true)}
				/>
				<main className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-5 sm:px-6">
					<Outlet />
				</main>
			</div>
			<ShortcutsDialog open={shell.helpOpen} onClose={() => shell.setHelpOpen(false)} />
		</div>
	);
};

export const AppShell: FC = (): ReactElement =>
	readSessionToken() === null ? <Navigate to={ROUTE.SIGN_IN} replace /> : <ShellLayout />;
