import { A } from "@mobily/ts-belt";
import { type FC, type ReactElement, useId } from "react";
import { cn } from "./cn";

export type TSegmentOption = {
	value: string;
	label: string;
	title?: string;
};

export type TSegmentedProps = {
	label: string;
	value: string;
	options: ReadonlyArray<TSegmentOption>;
	onChange: (value: string) => void;
};

export const Segmented: FC<TSegmentedProps> = (props): ReactElement => {
	const name = useId();
	return (
		<fieldset className="inline-flex rounded-md border border-line-strong bg-panel p-0.5">
			<legend className="sr-only">{props.label}</legend>
			{A.map(props.options, (option) => {
				const selected = option.value === props.value;
				return (
					<label
						key={option.value}
						title={option.title}
						className={cn(
							"inline-flex h-7 cursor-pointer items-center rounded-sm px-2.5 text-xs font-medium transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-focus",
							selected ? "bg-primary text-on-primary" : "text-ink-2 hover:bg-panel-muted hover:text-ink",
						)}
					>
						<input
							type="radio"
							name={name}
							value={option.value}
							checked={selected}
							onChange={() => props.onChange(option.value)}
							className="sr-only"
						/>
						{option.label}
					</label>
				);
			})}
		</fieldset>
	);
};
