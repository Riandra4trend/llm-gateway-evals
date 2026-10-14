import type { TRequestDetail } from "@lge/contracts";
import type { UseQueryResult } from "@tanstack/react-query";
import { X } from "lucide-react";
import type { FC, ReactElement } from "react";
import { match } from "ts-pattern";
import { BUTTON_VARIANT, Button } from "../../components/ui/button";
import { CopyButton, Mono } from "../../components/ui/mono";
import { ErrorState, Skeleton } from "../../components/ui/states";
import { useEscape, useFocusOnOpen } from "../../hooks/use-keyboard";
import { VIEW, viewState } from "../../lib/view-state";
import { REQUESTS_MESSAGE } from "../../messages/requests/message";
import { RequestDetail } from "./request-detail";

export type TRequestDrawerProps = {
	id: string | null;
	detail: UseQueryResult<TRequestDetail>;
	onClose: () => void;
};

const NEVER_EMPTY = (): boolean => false;

export const RequestDrawer: FC<TRequestDrawerProps> = (props): ReactElement | null => {
	const open = props.id !== null;
	const panel = useFocusOnOpen<HTMLElement>(open);
	useEscape(open, props.onClose);
	const view = viewState(props.detail, NEVER_EMPTY);
	return props.id === null ? null : (
		<>
			<div className="fixed inset-0 z-40 bg-[var(--lge-overlay)]" onClick={props.onClose} aria-hidden />
			<aside
				ref={panel}
				tabIndex={-1}
				role="dialog"
				aria-modal="true"
				aria-label={REQUESTS_MESSAGE.DETAIL_TITLE}
				className="fixed inset-y-0 right-0 z-50 flex w-full max-w-[620px] flex-col border-l border-line bg-panel-raised shadow-pop focus:outline-none"
			>
				<header className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
					<div className="min-w-0">
						<h2 className="text-sm font-semibold text-ink">{REQUESTS_MESSAGE.DETAIL_TITLE}</h2>
						<Mono value={props.id} className="text-ink-3" />
					</div>
					<div className="flex items-center gap-1">
						<CopyButton value={props.id} />
						<Button
							variant={BUTTON_VARIANT.GHOST}
							aria-label={REQUESTS_MESSAGE.DETAIL_CLOSE}
							onClick={props.onClose}
						>
							<X size={16} aria-hidden />
						</Button>
					</div>
				</header>
				<div className="flex-1 overflow-y-auto px-4 py-4">
					{match(view)
						.with({ kind: VIEW.ERROR }, (state) => (
							<ErrorState error={state.error} onRetry={() => void props.detail.refetch()} />
						))
						.with({ kind: VIEW.LOADING }, { kind: VIEW.EMPTY }, () => <Skeleton rows={12} height={16} />)
						.with({ kind: VIEW.READY }, (state) => <RequestDetail detail={state.data} />)
						.exhaustive()}
				</div>
			</aside>
		</>
	);
};
