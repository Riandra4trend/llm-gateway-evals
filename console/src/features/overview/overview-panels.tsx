import type { TOverview } from "@lge/contracts";
import type { FC, ReactElement } from "react";
import { BulletBars } from "../../components/charts/bullet-bars";
import { LineChart } from "../../components/charts/line-chart";
import { StackedColumns } from "../../components/charts/stacked-columns";
import { Panel } from "../../components/ui/panel";
import { fill, formatCompact, formatDuration, formatInteger } from "../../lib/format";
import { OVERVIEW_MESSAGE } from "../../messages/overview/message";
import {
	axisLabels,
	axisTitles,
	bucketName,
	labelEvery,
	latencySeries,
	TRAFFIC_SERIES,
	TRAFFIC_SWATCHES,
	teamRows,
	trafficColumns,
} from "./overview-model";

export type TOverviewPanelProps = {
	overview: TOverview;
};

const CHART_HEIGHT = 220;

export const TrafficPanel: FC<TOverviewPanelProps> = (props): ReactElement => (
	<Panel
		title={OVERVIEW_MESSAGE.TRAFFIC_TITLE}
		subtitle={fill(OVERVIEW_MESSAGE.TRAFFIC_SUBTITLE, { bucket: bucketName(props.overview) })}
	>
		<StackedColumns
			caption={OVERVIEW_MESSAGE.TRAFFIC_TITLE}
			series={TRAFFIC_SERIES}
			swatches={TRAFFIC_SWATCHES}
			columns={trafficColumns(props.overview)}
			height={CHART_HEIGHT}
			labelEvery={labelEvery(props.overview)}
			formatTick={formatCompact}
			formatValue={formatInteger}
		/>
	</Panel>
);

export const LatencyPanel: FC<TOverviewPanelProps> = (props): ReactElement => (
	<Panel
		title={OVERVIEW_MESSAGE.LATENCY_TITLE}
		subtitle={fill(OVERVIEW_MESSAGE.LATENCY_SUBTITLE, { bucket: bucketName(props.overview) })}
	>
		<LineChart
			caption={OVERVIEW_MESSAGE.LATENCY_TITLE}
			series={latencySeries(props.overview)}
			xLabels={axisLabels(props.overview)}
			xTitles={axisTitles(props.overview)}
			height={CHART_HEIGHT}
			labelEvery={labelEvery(props.overview)}
			formatValue={formatDuration}
		/>
	</Panel>
);

export const TeamSpendPanel: FC<TOverviewPanelProps> = (props): ReactElement => (
	<Panel title={OVERVIEW_MESSAGE.TEAM_TITLE} subtitle={OVERVIEW_MESSAGE.TEAM_SUBTITLE}>
		<BulletBars
			caption={OVERVIEW_MESSAGE.TEAM_TITLE}
			rows={teamRows(props.overview)}
			targetLabel={OVERVIEW_MESSAGE.BUDGET_LABEL}
		/>
	</Panel>
);
