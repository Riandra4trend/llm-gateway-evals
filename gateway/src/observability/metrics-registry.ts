import { A, D } from "@mobily/ts-belt";

export type TLabels = Readonly<Record<string, string>>;

export type TCounter = { inc: (labels?: TLabels, by?: number) => void };
export type TGauge = { set: (labels: TLabels, value: number) => void };
export type THistogram = { observe: (labels: TLabels, value: number) => void };

export type TMetricsRegistry = {
	counter: (name: string, help: string) => TCounter;
	gauge: (name: string, help: string) => TGauge;
	histogram: (name: string, help: string, buckets: ReadonlyArray<number>) => THistogram;
	render: () => string;
};

type TSeries = { labels: TLabels; value: number };
type THistogramSeries = { labels: TLabels; buckets: ReadonlyArray<number>; sum: number; count: number };
type TRenderer = () => ReadonlyArray<string>;

const METRIC_TYPE = { COUNTER: "counter", GAUGE: "gauge", HISTOGRAM: "histogram" } as const;
const INFINITY_LABEL = "+Inf";
const BUCKET_LABEL = "le";
const SUFFIX = { BUCKET: "_bucket", SUM: "_sum", COUNT: "_count" } as const;

export const escapeLabelValue = (value: string): string =>
	value.replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\n/g, "\\n");

const escapeHelp = (value: string): string => value.replace(/\\/g, "\\\\").replace(/\n/g, "\\n");

const sortedPairs = (labels: TLabels): ReadonlyArray<readonly [string, string]> =>
	A.sort(D.toPairs(labels as Record<string, string>), ([left], [right]) =>
		left < right ? -1 : Number(left > right),
	);

const labelKey = (labels: TLabels): string => JSON.stringify(sortedPairs(labels));

export const formatLabels = (labels: TLabels): string => {
	const pairs = sortedPairs(labels);
	return A.isEmpty(pairs)
		? ""
		: `{${A.join(
				A.map(pairs, ([key, value]) => `${key}="${escapeLabelValue(value)}"`),
				",",
			)}}`;
};

const formatNumber = (value: number): string =>
	value === Number.POSITIVE_INFINITY ? INFINITY_LABEL : String(value);

const header = (name: string, help: string, type: string): ReadonlyArray<string> => [
	`# HELP ${name} ${escapeHelp(help)}`,
	`# TYPE ${name} ${type}`,
];

export const createMetricsRegistry = (): TMetricsRegistry => {
	const renderers: Array<TRenderer> = [];

	const scalar = (name: string, help: string, type: string): Map<string, TSeries> => {
		const series = new Map<string, TSeries>();
		renderers.push(() => [
			...header(name, help, type),
			...A.map(
				[...series.values()],
				(entry) => `${name}${formatLabels(entry.labels)} ${formatNumber(entry.value)}`,
			),
		]);
		return series;
	};

	const counter = (name: string, help: string): TCounter => {
		const series = scalar(name, help, METRIC_TYPE.COUNTER);
		return {
			inc: (labels: TLabels = {}, by = 1): void => {
				const key = labelKey(labels);
				series.set(key, { labels, value: (series.get(key)?.value ?? 0) + by });
			},
		};
	};

	const gauge = (name: string, help: string): TGauge => {
		const series = scalar(name, help, METRIC_TYPE.GAUGE);
		return {
			set: (labels: TLabels, value: number): void => void series.set(labelKey(labels), { labels, value }),
		};
	};

	const histogram = (name: string, help: string, buckets: ReadonlyArray<number>): THistogram => {
		const bounds = A.sort(buckets, (left, right) => left - right);
		const series = new Map<string, THistogramSeries>();
		renderers.push(() => [
			...header(name, help, METRIC_TYPE.HISTOGRAM),
			...A.flat(
				A.map([...series.values()], (entry) => [
					...A.mapWithIndex([...bounds, Number.POSITIVE_INFINITY], (index, bound) => {
						const labels = { ...entry.labels, [BUCKET_LABEL]: formatNumber(bound) };
						return `${name}${SUFFIX.BUCKET}${formatLabels(labels)} ${A.get(entry.buckets, index) ?? entry.count}`;
					}),
					`${name}${SUFFIX.SUM}${formatLabels(entry.labels)} ${formatNumber(entry.sum)}`,
					`${name}${SUFFIX.COUNT}${formatLabels(entry.labels)} ${entry.count}`,
				]),
			),
		]);
		return {
			observe: (labels: TLabels, value: number): void => {
				const key = labelKey(labels);
				const current = series.get(key) ?? { labels, buckets: A.map(bounds, () => 0), sum: 0, count: 0 };
				series.set(key, {
					labels,
					buckets: A.mapWithIndex(
						current.buckets,
						(index, count) => count + Number(value <= (A.get(bounds, index) ?? 0)),
					),
					sum: current.sum + value,
					count: current.count + 1,
				});
			},
		};
	};

	const render = (): string => `${A.join(A.flat(A.map(renderers, (renderer) => renderer())), "\n")}\n`;

	return { counter, gauge, histogram, render };
};
