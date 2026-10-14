import { HEALTH_STATUS, UPSTREAM_MODE } from "@lge/contracts";
import { Keyboard, LogOut, Menu, Moon, Sun } from "lucide-react";
import type { FC, ReactElement } from "react";
import type { THealth } from "../../hooks/use-traffic";
import { COMMON_MESSAGE } from "../../messages/common/message";
import { THEME, type TTheme } from "../../shared/routes";
import { Badge } from "../ui/badge";
import { BUTTON_VARIANT, Button } from "../ui/button";
import { TONE } from "../ui/cn";

export type TTopBarProps = {
	health: THealth | undefined;
	theme: TTheme;
	onToggleTheme: () => void;
	onHelp: () => void;
	onSignOut: () => void;
	onMenu: () => void;
};

export const TopBar: FC<TTopBarProps> = (props): ReactElement => (
	<header className="sticky top-0 z-30 flex h-12 items-center gap-2 border-b border-line bg-panel/95 px-4 backdrop-blur">
		<Button
			variant={BUTTON_VARIANT.GHOST}
			className="lg:hidden"
			aria-label={COMMON_MESSAGE.MENU}
			onClick={props.onMenu}
		>
			<Menu size={18} aria-hidden />
		</Button>
		<div className="flex min-w-0 flex-1 items-center gap-2">
			{props.health === undefined ? null : (
				<>
					<Badge tone={props.health.status === HEALTH_STATUS.OK ? TONE.PASS : TONE.FAIL}>
						{props.health.status === HEALTH_STATUS.OK
							? COMMON_MESSAGE.GATEWAY_HEALTHY
							: COMMON_MESSAGE.GATEWAY_DEGRADED}
					</Badge>
					{props.health.upstreamMode === UPSTREAM_MODE.SIMULATOR ? (
						<span title={COMMON_MESSAGE.SIMULATED_HINT} className="hidden sm:inline-flex">
							<Badge tone={TONE.INFO}>{COMMON_MESSAGE.SIMULATED_UPSTREAM}</Badge>
						</span>
					) : (
						<Badge tone={TONE.NEUTRAL}>{COMMON_MESSAGE.LIVE_UPSTREAM}</Badge>
					)}
				</>
			)}
		</div>
		<span className="hidden sm:inline-flex">
			<Button
				variant={BUTTON_VARIANT.GHOST}
				aria-label={COMMON_MESSAGE.SHORTCUTS}
				title={COMMON_MESSAGE.SHORTCUTS}
				onClick={props.onHelp}
			>
				<Keyboard size={16} aria-hidden />
			</Button>
		</span>
		<Button
			variant={BUTTON_VARIANT.GHOST}
			aria-label={props.theme === THEME.DARK ? COMMON_MESSAGE.THEME_LIGHT : COMMON_MESSAGE.THEME_DARK}
			title={props.theme === THEME.DARK ? COMMON_MESSAGE.THEME_LIGHT : COMMON_MESSAGE.THEME_DARK}
			onClick={props.onToggleTheme}
		>
			{props.theme === THEME.DARK ? <Sun size={16} aria-hidden /> : <Moon size={16} aria-hidden />}
		</Button>
		<Button
			variant={BUTTON_VARIANT.GHOST}
			aria-label={COMMON_MESSAGE.SIGN_OUT}
			title={COMMON_MESSAGE.SIGN_OUT}
			onClick={props.onSignOut}
		>
			<LogOut size={16} aria-hidden />
		</Button>
	</header>
);
