import { OVERVIEW_WINDOW } from "@lge/contracts";
import type { FC, ReactElement } from "react";
import { match } from "ts-pattern";
import { cn } from "../../components/ui/cn";
import { PageHeader, Panel } from "../../components/ui/panel";
import { Segmented } from "../../components/ui/segmented";
import { EmptyState, ErrorState, Skeleton } from "../../components/ui/states";
import { VIEW, viewState } from "../../lib/view-state";
import { OVERVIEW_MESSAGE } from "../../messages/overview/message";
import { KpiRow } from "./kpi-row";
import { LatencyPanel, TeamSpendPanel, TrafficPanel } from "./overview-panels";
import { ModelUsagePanel, ProviderHealthPanel } from "./overview-tables";
import { useOverviewPage } from "./use-overview-page";

const WINDOW_OPTIONS = [
	{ value: OVERVIEW_WINDOW.DAY, label: OVERVIEW_MESSAGE.WINDOW_DAY },
	{ value: OVERVIEW_WINDOW.WEEK, label: OVERVIEW_MESSAGE.WINDOW_WEEK },
];

export const OverviewPage: FC = (): ReactElement => {
	const page = useOverviewPage();
	const view = viewState(page.overview, (overview) => overview.kpis.requests === 0);
	return (
		<>
			<PageHeader
				title={OVERVIEW_MESSAGE.TITLE}
				subtitle={OVERVIEW_MESSAGE.SUBTITLE}
				actions={
					<Segmented
						label={OVERVIEW_MESSAGE.WINDOW_LABEL}
						value={page.window}
						options={WINDOW_OPTIONS}
						onChange={page.setWindow}
					/>
				}
			/>
			{match(view)
				.with({ kind: VIEW.ERROR }, (state) => (
					<Panel>
						<ErrorState error={state.error} onRetry={() => void page.overview.refetch()} />
					</Panel>
				))
				.with({ kind: VIEW.LOADING }, () => (
					<Panel>
						<Skeleton rows={8} height={18} />
					</Panel>
				))
				.with({ kind: VIEW.EMPTY }, () => (
					<Panel>
						<EmptyState title={OVERVIEW_MESSAGE.EMPTY_TITLE} body={OVERVIEW_MESSAGE.EMPTY_BODY} />
					</Panel>
				))
				.with({ kind: VIEW.READY }, (state) => (
					<div className={cn("space-y-4 transition-opacity", state.stale ? "opacity-60" : "")}>
						<KpiRow kpis={state.data.kpis} />
						<div className="grid gap-4 xl:grid-cols-2">
							<TrafficPanel overview={state.data} />
							<LatencyPanel overview={state.data} />
						</div>
						<div className="grid gap-4 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1.4fr)_minmax(0,0.9fr)]">
							<TeamSpendPanel overview={state.data} />
							<ModelUsagePanel models={state.data.byModel} />
							<ProviderHealthPanel providers={page.routing.data?.providers ?? []} />
						</div>
					</div>
				))
				.exhaustive()}
		</>
	);
};
