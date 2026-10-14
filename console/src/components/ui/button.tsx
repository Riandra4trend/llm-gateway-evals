import type { ButtonHTMLAttributes, FC, ReactElement, ReactNode } from "react";
import { match } from "ts-pattern";
import { cn } from "./cn";

export const BUTTON_VARIANT = {
	PRIMARY: "primary",
	ACCENT: "accent",
	SECONDARY: "secondary",
	GHOST: "ghost",
	DANGER: "danger",
} as const;
export type TButtonVariant = (typeof BUTTON_VARIANT)[keyof typeof BUTTON_VARIANT];

export const BUTTON_SIZE = {
	SM: "sm",
	MD: "md",
} as const;
export type TButtonSize = (typeof BUTTON_SIZE)[keyof typeof BUTTON_SIZE];

export type TButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
	variant?: TButtonVariant;
	icon?: ReactNode;
	size?: TButtonSize;
};

const variantClass = (variant: TButtonVariant): string =>
	match(variant)
		.with(
			BUTTON_VARIANT.PRIMARY,
			() => "bg-primary text-on-primary hover:bg-primary-hover border-transparent",
		)
		.with(BUTTON_VARIANT.ACCENT, () => "bg-accent text-on-accent hover:bg-accent-hover border-transparent")
		.with(BUTTON_VARIANT.SECONDARY, () => "bg-panel text-ink hover:bg-panel-muted border-line-strong")
		.with(
			BUTTON_VARIANT.GHOST,
			() => "bg-transparent text-ink-2 hover:bg-panel-muted hover:text-ink border-transparent",
		)
		.with(BUTTON_VARIANT.DANGER, () => "bg-panel text-fail-ink hover:bg-fail-soft border-line-strong")
		.exhaustive();

export const Button: FC<TButtonProps> = (props): ReactElement => {
	const {
		variant = BUTTON_VARIANT.SECONDARY,
		icon,
		size = BUTTON_SIZE.MD,
		className,
		children,
		type = "button",
		...rest
	} = props;
	return (
		<button
			type={type}
			className={cn(
				"inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md border font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50",
				size === BUTTON_SIZE.SM ? "h-7 px-2.5 text-xs" : "h-8 px-3 text-[13px]",
				variantClass(variant),
				className,
			)}
			{...rest}
		>
			{icon}
			{children}
		</button>
	);
};
