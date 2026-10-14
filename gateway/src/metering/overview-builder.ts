import {
	mapPresent,
	REQUEST_STATUS,
	type TModelUsage,
	type TOverviewBucket,
	type TOverviewKpis,
	type TRequestStatus,
} from "@lge/contracts";
import { A, D } from "@mobily/ts-belt";
import type { TPiiCounts } from "../pii/guard";
import { percentile, ratio, sumBy } from "./stats";

export type TOverviewRow = {
	ts: number;
	status: TRequestStatus;
	latencyMs: number;
	ttftMs: number | null;
	stream: boolean;
	fallback: boolean;
	costMicroIdr: number;
	piiCounts: TPiiCounts;
	inputTokens: number;
	outputTokens: number;
	providerId: string | null;
	model: string | null;
	team: string;
};

const ERROR_STATUSES: ReadonlySet<TRequestStatus> = new Set([
	REQUEST_STATUS.FAILED,
	REQUEST_STATUS.STREAM_ERROR,
]);
const REJECTED_STATUSES: ReadonlySet<TRequestStatus> = new Set([
	REQUEST_STATUS.BLOCKED,
	REQUEST_STATUS.RATE_LIMITED,
	REQUEST_STATUS.BUDGET_EXCEEDED,
	REQUEST_STATUS.REJECTED,
]);
const ROUTED_STATUSES: ReadonlySet<TRequestStatus> = new Set([
	REQUEST_STATUS.OK,
	REQUEST_STATUS.FAILED,
	REQUEST_STATUS.STREAM_ERROR,
]);
const P50 = 0.5;
const P95 = 0.95;
const MODEL_SEPARATOR = "/";

const isOk = (row: TOverviewRow): boolean => row.status === REQUEST_STATUS.OK;
const countWhere = (rows: ReadonlyArray<TOverviewRow>, predicate: (row: TOverviewRow) => boolean): number =>
	A.length(A.filter(rows, predicate));
const piiTotal = (row: TOverviewRow): number =>
	sumBy(D.values(row.piiCounts as Record<string, number>), (count) => count);
const latencies = (rows: ReadonlyArray<TOverviewRow>): ReadonlyArray<number> =>
	A.map(A.filter(rows, isOk), (row) => row.latencyMs);

export const buildKpis = (
	rows: ReadonlyArray<TOverviewRow>,
	month: { spentMicro: number; budgetIdr: number },
): TOverviewKpis => {
	const cached = countWhere(rows, (row) => row.status === REQUEST_STATUS.CACHED);
	const ok = countWhere(rows, isOk);
	const routed = A.filter(rows, (row) => ROUTED_STATUSES.has(row.status));
	return {
		requests: A.length(rows),
		errorRate: ratio(
			countWhere(rows, (row) => ERROR_STATUSES.has(row.status)),
			A.length(rows),
		),
		policyRejections: countWhere(rows, (row) => REJECTED_STATUSES.has(row.status)),
		p50LatencyMs: percentile(latencies(rows), P50),
		p95LatencyMs: percentile(latencies(rows), P95),
		p95TtftMs: percentile(
			mapPresent(rows, (row) => (isOk(row) && row.stream ? row.ttftMs : null)),
			P95,
		),
		cacheHitRate: ratio(cached, cached + ok),
		fallbackRate: ratio(
			countWhere(routed, (row) => row.fallback),
			A.length(routed),
		),
		spendMicroIdr: sumBy(rows, (row) => row.costMicroIdr),
		monthSpendMicroIdr: month.spentMicro,
		monthBudgetIdr: month.budgetIdr,
		piiDetections: sumBy(rows, piiTotal),
		inputTokens: sumBy(rows, (row) => row.inputTokens),
		outputTokens: sumBy(rows, (row) => row.outputTokens),
	};
};

export const buildSeries = (
	rows: ReadonlyArray<TOverviewRow>,
	from: number,
	to: number,
	bucketMs: number,
): ReadonlyArray<TOverviewBucket> =>
	A.map(
		A.makeWithIndex(Math.ceil((to - from) / bucketMs), (index) => from + index * bucketMs),
		(start): TOverviewBucket => {
			const inBucket = A.filter(rows, (row) => row.ts >= start && row.ts < start + bucketMs);
			return {
				start,
				requests: A.length(inBucket),
				errors: countWhere(inBucket, (row) => ERROR_STATUSES.has(row.status)),
				rejected: countWhere(inBucket, (row) => REJECTED_STATUSES.has(row.status)),
				cached: countWhere(inBucket, (row) => row.status === REQUEST_STATUS.CACHED),
				p50LatencyMs: percentile(latencies(inBucket), P50),
				p95LatencyMs: percentile(latencies(inBucket), P95),
				spendMicroIdr: sumBy(inBucket, (row) => row.costMicroIdr),
			};
		},
	);

export const buildModelUsage = (rows: ReadonlyArray<TOverviewRow>): ReadonlyArray<TModelUsage> => {
	const groups = A.groupBy(
		A.filter(rows, (row) => isOk(row) && row.providerId !== null && row.model !== null),
		(row) => `${row.providerId}${MODEL_SEPARATOR}${row.model}`,
	);
	return A.sortBy(
		A.map(D.values(groups as Record<string, ReadonlyArray<TOverviewRow>>), (group): TModelUsage => {
			const first = group[0] as TOverviewRow;
			return {
				providerId: first.providerId ?? "",
				model: first.model ?? "",
				requests: A.length(group),
				inputTokens: sumBy(group, (row) => row.inputTokens),
				outputTokens: sumBy(group, (row) => row.outputTokens),
				spendMicroIdr: sumBy(group, (row) => row.costMicroIdr),
				p95LatencyMs: percentile(latencies(group), P95),
			};
		}),
		(usage) => -usage.requests,
	);
};

export const buildPiiByKind = (
	rows: ReadonlyArray<TOverviewRow>,
): ReadonlyArray<{ kind: string; count: number }> =>
	A.sortBy(
		A.map(
			D.toPairs(
				A.reduce(rows, {} as Record<string, number>, (totals, row) =>
					A.reduce(D.toPairs(row.piiCounts as Record<string, number>), totals, (acc, [kind, count]) => ({
						...acc,
						[kind]: (acc[kind] ?? 0) + count,
					})),
				),
			),
			([kind, count]) => ({ kind, count }),
		),
		(entry) => -entry.count,
	);

export const buildStatusCounts = (
	rows: ReadonlyArray<TOverviewRow>,
): ReadonlyArray<{ status: TRequestStatus; count: number }> =>
	A.filter(
		A.map(D.values(REQUEST_STATUS), (status) => ({
			status,
			count: countWhere(rows, (row) => row.status === status),
		})),
		(entry) => entry.count > 0,
	);
