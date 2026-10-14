import type {
	FC,
	InputHTMLAttributes,
	ReactElement,
	ReactNode,
	SelectHTMLAttributes,
	TextareaHTMLAttributes,
} from "react";
import { cn } from "./cn";

const CONTROL =
	"w-full rounded-md border border-line-strong bg-panel px-2.5 text-[13px] text-ink placeholder:text-ink-3 focus:border-focus focus:outline-none";

export type TFieldProps = {
	label: string;
	hint?: string;
	htmlFor: string;
	children: ReactNode;
	className?: string;
};

export const Field: FC<TFieldProps> = (props): ReactElement => (
	<div className={cn("flex min-w-0 flex-col gap-1", props.className)}>
		<label htmlFor={props.htmlFor} className="text-xs font-medium text-ink-2">
			{props.label}
		</label>
		{props.children}
		{props.hint === undefined ? null : <p className="text-[11px] text-ink-3">{props.hint}</p>}
	</div>
);

export const TextInput: FC<InputHTMLAttributes<HTMLInputElement>> = (props): ReactElement => {
	const { className, ...rest } = props;
	return <input className={cn(CONTROL, "h-8", className)} {...rest} />;
};

export const TextArea: FC<TextareaHTMLAttributes<HTMLTextAreaElement>> = (props): ReactElement => {
	const { className, ...rest } = props;
	return <textarea className={cn(CONTROL, "py-2 font-mono text-xs leading-relaxed", className)} {...rest} />;
};

export const Select: FC<SelectHTMLAttributes<HTMLSelectElement>> = (props): ReactElement => {
	const { className, ...rest } = props;
	return <select className={cn(CONTROL, "h-8 pr-7", className)} {...rest} />;
};

export type TCheckboxProps = InputHTMLAttributes<HTMLInputElement> & {
	label: string;
};

export const Checkbox: FC<TCheckboxProps> = (props): ReactElement => {
	const { label, className, ...rest } = props;
	return (
		<label
			className={cn(
				"inline-flex cursor-pointer select-none items-center gap-2 text-[13px] text-ink-2",
				className,
			)}
		>
			<input type="checkbox" className="size-3.5 accent-[var(--lge-graphite)]" {...rest} />
			{label}
		</label>
	);
};
