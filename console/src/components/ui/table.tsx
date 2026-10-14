import type { FC, HTMLAttributes, ReactElement, ReactNode, TdHTMLAttributes, ThHTMLAttributes } from "react";
import { cn } from "./cn";

export type TTableProps = HTMLAttributes<HTMLTableElement> & {
	label: string;
	children: ReactNode;
};

export const Table: FC<TTableProps> = (props): ReactElement => {
	const { label, className, children, ...rest } = props;
	return (
		<div className="overflow-x-auto">
			<table
				aria-label={label}
				className={cn("group w-full border-collapse text-left text-[13px]", className)}
				{...rest}
			>
				{children}
			</table>
		</div>
	);
};

export const Th: FC<ThHTMLAttributes<HTMLTableCellElement>> = (props): ReactElement => {
	const { className, ...rest } = props;
	return (
		<th
			scope="col"
			className={cn(
				"sticky top-0 z-[1] whitespace-nowrap border-b border-line bg-panel-muted px-3 py-2 text-[11px] font-semibold uppercase tracking-wide text-ink-3",
				className,
			)}
			{...rest}
		/>
	);
};

export const Td: FC<TdHTMLAttributes<HTMLTableCellElement>> = (props): ReactElement => {
	const { className, ...rest } = props;
	return <td className={cn("border-b border-line px-3 py-2 align-middle", className)} {...rest} />;
};

export type TRowProps = HTMLAttributes<HTMLTableRowElement> & {
	active?: boolean;
	cursor?: boolean;
	interactive?: boolean;
};

export const Row: FC<TRowProps> = (props): ReactElement => {
	const { active, cursor, interactive, className, ...rest } = props;
	return (
		<tr
			className={cn(
				interactive ? "cursor-pointer hover:bg-panel-muted" : "",
				active ? "bg-panel-muted shadow-[inset_2px_0_0_var(--lge-focus)]" : "",
				cursor ? "group-focus:bg-panel-muted group-focus:shadow-[inset_2px_0_0_var(--lge-focus)]" : "",
				className,
			)}
			{...rest}
		/>
	);
};
