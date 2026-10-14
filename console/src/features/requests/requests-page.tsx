import { A } from "@mobily/ts-belt";
import type { FC, ReactElement } from "react";
import { match } from "ts-pattern";
import { Button } from "../../components/ui/button";
import { cn } from "../../components/ui/cn";
import { PageHeader, Panel } from "../../components/ui/panel";
import { EmptyState, ErrorState, Skeleton } from "../../components/ui/states";
import { flattenPages } from "../../hooks/use-traffic";
import { fill, formatInteger } from "../../lib/format";
import { VIEW, viewState } from "../../lib/view-state";
import { COMMON_MESSAGE } from "../../messages/common/message";
import { REQUESTS_MESSAGE } from "../../messages/requests/message";
import { RequestDrawer } from "./request-drawer";
import { RequestsFilters } from "./requests-filters";
import { RequestsTable } from "./requests-table";
import { useRequestsPage } from "./use-requests-page";

export const RequestsPage: FC = (): ReactElement => {
	const page = useRequestsPage();
	const view = viewState(page.requests, (data) => A.isEmpty(flattenPages(data)));
	return (
		<>
			<PageHeader title={REQUESTS_MESSAGE.TITLE} subtitle={REQUESTS_MESSAGE.SUBTITLE} />
			<Panel flush>
				<RequestsFilters
					filters={page.filters}
					search={page.search}
					keys={page.keys}
					count={fill(REQUESTS_MESSAGE.COUNT, {
						shown: formatInteger(A.length(page.rows)),
						total: formatInteger(page.total),
					})}
					onSearch={page.setSearch}
					onStatus={page.setStatus}
					onKey={page.setKey}
					onPii={page.setPii}
				/>
				{match(view)
					.with({ kind: VIEW.ERROR }, (state) => (
						<ErrorState error={state.error} onRetry={() => void page.requests.refetch()} />
					))
					.with({ kind: VIEW.LOADING }, () => (
						<div className="p-4">
							<Skeleton rows={12} height={18} />
						</div>
					))
					.with({ kind: VIEW.EMPTY }, () => (
						<EmptyState title={REQUESTS_MESSAGE.EMPTY_TITLE} body={REQUESTS_MESSAGE.EMPTY_BODY} />
					))
					.with({ kind: VIEW.READY }, (state) => (
						<div className={cn("transition-opacity", state.stale ? "opacity-60" : "")}>
							<RequestsTable
								rows={page.rows}
								activeIndex={page.navigation.activeIndex}
								selectedId={page.selectedId}
								onKeyDown={page.navigation.onKeyDown}
								onSelect={(index, id) => {
									page.navigation.setActiveIndex(index);
									page.open(id);
								}}
							/>
							<div className="flex items-center justify-between gap-3 px-4 py-3">
								<p className="hidden text-[11px] text-ink-3 sm:block">{REQUESTS_MESSAGE.ROW_HINT}</p>
								{page.requests.hasNextPage ? (
									<Button
										disabled={page.requests.isFetchingNextPage}
										onClick={() => void page.requests.fetchNextPage()}
									>
										{page.requests.isFetchingNextPage ? COMMON_MESSAGE.LOADING : COMMON_MESSAGE.LOAD_MORE}
									</Button>
								) : null}
							</div>
						</div>
					))
					.exhaustive()}
			</Panel>
			<RequestDrawer id={page.selectedId} detail={page.detail} onClose={page.close} />
		</>
	);
};
