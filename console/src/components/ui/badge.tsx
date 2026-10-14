import { CircleCheck, CircleDashed, CircleDot, CircleX, Sparkles, TriangleAlert } from "lucide-react";
import type { FC, ReactElement, ReactNode } from "react";
import { match } from "ts-pattern";
import { cn, TONE, type TTone } from "./cn";

export type TBadgeProps = {
	tone: TTone;
	children: ReactNode;
	withIcon?: boolean;
	className?: string;
};

const toneClass = (tone: TTone): string =>
	match(tone)
		.with(TONE.PASS, () => "bg-pass-soft text-pass-ink")
		.with(TONE.FAIL, () => "bg-fail-soft text-fail-ink")
		.with(TONE.WARN, () => "bg-warn-soft text-warn-ink")
		.with(TONE.ACCENT, () => "bg-accent-soft text-accent-ink")
		.with(TONE.INFO, () => "bg-panel-muted text-ink-2 ring-1 ring-inset ring-line")
		.with(TONE.NEUTRAL, () => "bg-panel-muted text-ink-2")
		.exhaustive();

const ICON_SIZE = 13;

const toneIcon = (tone: TTone): ReactNode =>
	match(tone)
		.with(TONE.PASS, () => <CircleCheck size={ICON_SIZE} aria-hidden />)
		.with(TONE.FAIL, () => <CircleX size={ICON_SIZE} aria-hidden />)
		.with(TONE.WARN, () => <TriangleAlert size={ICON_SIZE} aria-hidden />)
		.with(TONE.ACCENT, () => <Sparkles size={ICON_SIZE} aria-hidden />)
		.with(TONE.INFO, () => <CircleDot size={ICON_SIZE} aria-hidden />)
		.with(TONE.NEUTRAL, () => <CircleDashed size={ICON_SIZE} aria-hidden />)
		.exhaustive();

export const Badge: FC<TBadgeProps> = (props): ReactElement => (
	<span
		className={cn(
			"inline-flex h-5 items-center gap-1 whitespace-nowrap rounded-sm px-1.5 text-xs font-medium",
			toneClass(props.tone),
			props.className,
		)}
	>
		{props.withIcon === false ? null : toneIcon(props.tone)}
		{props.children}
	</span>
);
