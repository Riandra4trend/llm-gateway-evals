import { A } from "@mobily/ts-belt";
import type { FC, ReactElement } from "react";
import { SEGMENT, segmentPlaceholders } from "../../lib/placeholders";
import { cn } from "./cn";

export type TMaskedTextProps = {
	text: string;
	className?: string;
};

export const MaskedText: FC<TMaskedTextProps> = (props): ReactElement => (
	<pre
		className={cn(
			"whitespace-pre-wrap break-words font-mono text-xs leading-relaxed text-ink",
			props.className,
		)}
	>
		{A.mapWithIndex(segmentPlaceholders(props.text), (index, segment) =>
			segment.kind === SEGMENT.MASK ? (
				<mark
					key={index}
					className="rounded-sm bg-mask px-1 py-px font-medium text-on-mask ring-1 ring-inset ring-line-strong"
				>
					{segment.text}
				</mark>
			) : (
				<span key={index}>{segment.text}</span>
			),
		)}
	</pre>
);
