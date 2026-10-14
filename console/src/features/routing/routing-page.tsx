import { UPSTREAM_MODE } from "@lge/contracts";
import { A } from "@mobily/ts-belt";
import type { FC, ReactElement } from "react";
import { match } from "ts-pattern";
import { cn } from "../../components/ui/cn";
import { PageHeader, Panel } from "../../components/ui/panel";
import { ErrorState, Skeleton } from "../../components/ui/states";
import { VIEW, viewState } from "../../lib/view-state";
import { ROUTING_MESSAGE } from "../../messages/routing/message";
import { AliasChains } from "./alias-chains";
import { ProvidersTable } from "./providers-table";
import { TestRequestPanel } from "./test-request-panel";
import { useRoutingPage } from "./use-routing-page";

export const RoutingPage: FC = (): ReactElement => {
	const page = useRoutingPage();
	const view = viewState(page.routing, (data) => A.isEmpty(data.providers));
	return (
		<>
			<PageHeader title={ROUTING_MESSAGE.TITLE} subtitle={ROUTING_MESSAGE.SUBTITLE} />
			{match(view)
				.with({ kind: VIEW.ERROR }, (state) => (
					<Panel>
						<ErrorState error={state.error} onRetry={() => void page.routing.refetch()} />
					</Panel>
				))
				.with({ kind: VIEW.LOADING }, { kind: VIEW.EMPTY }, () => (
					<Panel>
						<Skeleton rows={8} height={20} />
					</Panel>
				))
				.with({ kind: VIEW.READY }, (state) => (
					<div className={cn("space-y-4 transition-opacity", state.stale ? "opacity-60" : "")}>
						<Panel
							title={ROUTING_MESSAGE.PROVIDERS_TITLE}
							subtitle={
								state.data.upstreamMode === UPSTREAM_MODE.SIMULATOR
									? ROUTING_MESSAGE.SIMULATED_NOTE
									: undefined
							}
							flush
						>
							<ProvidersTable providers={state.data.providers} now={page.routing.dataUpdatedAt} />
						</Panel>
						<div className="grid gap-4 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
							<AliasChains aliases={state.data.aliases} providers={state.data.providers} />
							<TestRequestPanel page={page} aliases={state.data.aliases} />
						</div>
					</div>
				))
				.exhaustive()}
		</>
	);
};
