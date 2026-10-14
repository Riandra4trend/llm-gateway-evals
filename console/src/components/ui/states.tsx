import { A } from "@mobily/ts-belt";
import { Inbox, RefreshCw, TriangleAlert } from "lucide-react";
import type { FC, ReactElement } from "react";
import { EApiError, errorCopy } from "../../lib/api-client";
import { COMMON_MESSAGE } from "../../messages/common/message";
import { ERROR_MESSAGE } from "../../messages/errors/message";
import { Button } from "./button";

export type TEmptyStateProps = {
	title: string;
	body: string;
};

export const EmptyState: FC<TEmptyStateProps> = (props): ReactElement => (
	<div className="flex flex-col items-center justify-center px-6 py-12 text-center">
		<Inbox size={28} className="text-ink-3" aria-hidden />
		<p className="mt-3 text-[13px] font-semibold text-ink">{props.title}</p>
		<p className="mt-1 max-w-md text-xs text-ink-3">{props.body}</p>
	</div>
);

export type TErrorStateProps = {
	error: unknown;
	onRetry?: () => void;
};

export const ErrorState: FC<TErrorStateProps> = (props): ReactElement => {
	const requestId = props.error instanceof EApiError ? props.error.requestId : null;
	return (
		<div role="alert" className="flex flex-col items-center justify-center px-6 py-10 text-center">
			<TriangleAlert size={26} className="text-fail" aria-hidden />
			<p className="mt-3 text-[13px] font-semibold text-ink">{ERROR_MESSAGE.TITLE}</p>
			<p className="mt-1 max-w-md text-xs text-ink-2">{errorCopy(props.error)}</p>
			{requestId === null ? null : (
				<p className="mt-2 font-mono text-[11px] text-ink-3">
					{ERROR_MESSAGE.REFERENCE} {requestId}
				</p>
			)}
			{props.onRetry === undefined ? null : (
				<Button className="mt-4" icon={<RefreshCw size={14} aria-hidden />} onClick={props.onRetry}>
					{COMMON_MESSAGE.RETRY}
				</Button>
			)}
		</div>
	);
};

export type TSkeletonProps = {
	rows?: number;
	height?: number;
};

export const Skeleton: FC<TSkeletonProps> = (props): ReactElement => (
	<div className="space-y-2" aria-busy="true">
		<span className="sr-only">{COMMON_MESSAGE.LOADING}</span>
		{A.makeWithIndex(props.rows ?? 4, (index) => (
			<div
				key={index}
				className="animate-pulse rounded-sm bg-panel-muted"
				style={{ height: props.height ?? 14 }}
			/>
		))}
	</div>
);
