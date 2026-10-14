import type { FC, ReactElement } from "react";
import { match } from "ts-pattern";
import { cn } from "./cn";

export const METER_WARN_AT = 0.8;
export const METER_FULL_AT = 0.95;

export type TMeterProps = {
	ratio: number;
	label: string;
	className?: string;
};

export const meterTone = (ratio: number): string =>
	match(ratio)
		.when(
			(value) => value >= METER_FULL_AT,
			() => "bg-fail",
		)
		.when(
			(value) => value >= METER_WARN_AT,
			() => "bg-warn",
		)
		.otherwise(() => "bg-data-1");

export const Meter: FC<TMeterProps> = (props): ReactElement => {
	const clamped = Math.max(0, Math.min(1, props.ratio));
	return (
		// biome-ignore lint/a11y/useSemanticElements: a native <meter> cannot take the token colours consistently across browsers, so the ARIA meter role carries the semantics
		<div
			role="meter"
			aria-label={props.label}
			aria-valuemin={0}
			aria-valuemax={100}
			aria-valuenow={Math.round(clamped * 100)}
			className={cn(
				"h-1.5 w-full overflow-hidden rounded-full bg-panel-muted ring-1 ring-inset ring-line",
				props.className,
			)}
		>
			<div
				className={cn("h-full rounded-full", meterTone(props.ratio))}
				style={{ width: `${clamped * 100}%` }}
			/>
		</div>
	);
};
