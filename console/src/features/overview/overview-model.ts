import {
	MICRO_PER_RUPIAH,
	MS_PER_HOUR,
	OVERVIEW_WINDOW,
	type TOverview,
	type TOverviewBucket,
} from "@lge/contracts";
import { A } from "@mobily/ts-belt";
import type { TBulletRow } from "../../components/charts/bullet-bars";
import { formatDay, formatDayTime, formatHour, formatRupiah, formatRupiahMicro } from "../../lib/format";
import type { TLineSeries } from "../../lib/line-layout";
import type { TStackColumn, TStackSeries } from "../../lib/stacked-layout";
import { OVERVIEW_MESSAGE } from "../../messages/overview/message";

export const TRAFFIC_KEY = { FAILED: "failed", SERVED: "served", REFUSED: "refused" } as const;
export const LATENCY_KEY = { P95: "p95", P50: "p50" } as const;

export const TRAFFIC_SERIES: ReadonlyArray<TStackSeries> = [
	{ key: TRAFFIC_KEY.FAILED, label: OVERVIEW_MESSAGE.SERIES_FAILED, fill: "fill-data-fail" },
	{ key: TRAFFIC_KEY.SERVED, label: OVERVIEW_MESSAGE.SERIES_SERVED, fill: "fill-data-1" },
	{ key: TRAFFIC_KEY.REFUSED, label: OVERVIEW_MESSAGE.SERIES_REFUSED, fill: "fill-data-warn" },
];

export const TRAFFIC_SWATCHES: Readonly<Record<string, string>> = {
	[TRAFFIC_KEY.FAILED]: "bg-data-fail",
	[TRAFFIC_KEY.SERVED]: "bg-data-1",
	[TRAFFIC_KEY.REFUSED]: "bg-data-warn",
};

const HOURS_PER_LABEL = 3;
const BUCKETS_PER_DAY = 4;

export const labelEvery = (overview: TOverview): number =>
	overview.window === OVERVIEW_WINDOW.DAY ? HOURS_PER_LABEL : BUCKETS_PER_DAY;

const axisLabel = (overview: TOverview, bucket: TOverviewBucket): string =>
	overview.bucketMs <= MS_PER_HOUR ? formatHour(bucket.start) : formatDay(bucket.start);

export const trafficColumns = (overview: TOverview): ReadonlyArray<TStackColumn> =>
	A.map(overview.series, (bucket) => ({
		label: axisLabel(overview, bucket),
		title: formatDayTime(bucket.start),
		values: {
			[TRAFFIC_KEY.FAILED]: bucket.errors,
			[TRAFFIC_KEY.SERVED]: Math.max(0, bucket.requests - bucket.errors - bucket.rejected),
			[TRAFFIC_KEY.REFUSED]: bucket.rejected,
		},
	}));

export const latencySeries = (overview: TOverview): ReadonlyArray<TLineSeries> => [
	{
		key: LATENCY_KEY.P95,
		label: OVERVIEW_MESSAGE.SERIES_P95,
		stroke: "stroke-data-1",
		dot: "fill-data-1",
		swatch: "bg-data-1",
		values: A.map(overview.series, (bucket) => bucket.p95LatencyMs),
	},
	{
		key: LATENCY_KEY.P50,
		label: OVERVIEW_MESSAGE.SERIES_P50,
		stroke: "stroke-data-context",
		dot: "fill-data-context",
		swatch: "bg-data-context",
		values: A.map(overview.series, (bucket) => bucket.p50LatencyMs),
	},
];

export const axisLabels = (overview: TOverview): ReadonlyArray<string> =>
	A.map(overview.series, (bucket) => axisLabel(overview, bucket));

export const axisTitles = (overview: TOverview): ReadonlyArray<string> =>
	A.map(overview.series, (bucket) => formatDayTime(bucket.start));

export const teamRows = (overview: TOverview): ReadonlyArray<TBulletRow> =>
	A.map(
		A.filter(overview.byTeam, (team) => team.monthBudgetIdr > 0 || team.monthSpendMicroIdr > 0),
		(team) => ({
			key: team.team,
			label: team.team,
			value: team.monthSpendMicroIdr / MICRO_PER_RUPIAH,
			target: team.monthBudgetIdr,
			valueText: formatRupiahMicro(team.monthSpendMicroIdr),
			targetText: formatRupiah(team.monthBudgetIdr),
		}),
	);

export const bucketName = (overview: TOverview): string =>
	overview.bucketMs <= MS_PER_HOUR ? OVERVIEW_MESSAGE.BUCKET_HOUR : OVERVIEW_MESSAGE.BUCKET_SIX_HOURS;
