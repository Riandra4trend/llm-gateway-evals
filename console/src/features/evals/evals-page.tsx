import { A } from "@mobily/ts-belt";
import type { FC, ReactElement } from "react";
import { match } from "ts-pattern";
import { PageHeader, Panel } from "../../components/ui/panel";
import { EmptyState, ErrorState, Skeleton } from "../../components/ui/states";
import { VIEW, viewState } from "../../lib/view-state";
import { EVALS_MESSAGE } from "../../messages/evals/message";
import { EvalsTable } from "./evals-table";
import { useEvalsPage } from "./use-evals-page";

export const EvalsPage: FC = (): ReactElement => {
	const page = useEvalsPage();
	const view = viewState(page.runs, (data) => A.isEmpty(data.items));
	return (
		<>
			<PageHeader title={EVALS_MESSAGE.TITLE} subtitle={EVALS_MESSAGE.SUBTITLE} />
			<Panel flush>
				{match(view)
					.with({ kind: VIEW.ERROR }, (state) => (
						<ErrorState error={state.error} onRetry={() => void page.runs.refetch()} />
					))
					.with({ kind: VIEW.LOADING }, () => (
						<div className="p-4">
							<Skeleton rows={6} height={24} />
						</div>
					))
					.with({ kind: VIEW.EMPTY }, () => (
						<EmptyState title={EVALS_MESSAGE.EMPTY_TITLE} body={EVALS_MESSAGE.EMPTY_BODY} />
					))
					.with({ kind: VIEW.READY }, (state) => (
						<>
							<EvalsTable
								runs={state.data.items}
								activeIndex={page.navigation.activeIndex}
								onOpen={page.open}
								onKeyDown={page.navigation.onKeyDown}
							/>
							<p className="hidden px-4 py-3 text-[11px] text-ink-3 sm:block">{EVALS_MESSAGE.ROW_HINT}</p>
						</>
					))
					.exhaustive()}
			</Panel>
		</>
	);
};
