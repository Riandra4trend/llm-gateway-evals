import { Check, Copy } from "lucide-react";
import type { FC, ReactElement } from "react";
import { useCopy } from "../../hooks/use-copy";
import { COMMON_MESSAGE } from "../../messages/common/message";
import { cn } from "./cn";

export type TMonoProps = {
	value: string;
	className?: string;
	truncate?: boolean;
};

export const Mono: FC<TMonoProps> = (props): ReactElement => (
	<span
		className={cn("font-mono text-[12px]", props.truncate ? "block truncate" : "", props.className)}
		title={props.value}
	>
		{props.value}
	</span>
);

export type TCopyButtonProps = {
	value: string;
};

export const CopyButton: FC<TCopyButtonProps> = (props): ReactElement => {
	const { copied, copy } = useCopy(props.value);
	return (
		<button
			type="button"
			onClick={copy}
			className="inline-flex h-7 items-center gap-1 rounded-md border border-line-strong px-2 text-xs text-ink-2 hover:bg-panel-muted"
		>
			{copied ? <Check size={13} aria-hidden /> : <Copy size={13} aria-hidden />}
			{copied ? COMMON_MESSAGE.COPIED : COMMON_MESSAGE.COPY}
		</button>
	);
};
