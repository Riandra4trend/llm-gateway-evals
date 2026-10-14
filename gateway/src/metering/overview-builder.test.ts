import { MS_PER_HOUR, PII_KIND, REQUEST_STATUS, type TRequestStatus } from "@lge/contracts";
import { A } from "@mobily/ts-belt";
import { describe, expect, it } from "vitest";
import {
	buildKpis,
	buildModelUsage,
	buildPiiByKind,
	buildSeries,
	type TOverviewRow,
} from "./overview-builder";

const START = Date.UTC(2026, 9, 13, 17, 0);

const row = (
	minutesIn: number,
	status: TRequestStatus,
	latencyMs: number,
	overrides: Partial<TOverviewRow> = {},
): TOverviewRow => ({
	ts: START + minutesIn * 60_000,
	status,
	latencyMs,
	ttftMs: null,
	stream: false,
	fallback: false,
	costMicroIdr: 1_000_000,
	piiCounts: {},
	inputTokens: 100,
	outputTokens: 50,
	providerId: "openai-sim",
	model: "sim-fast",
	team: "Customer Care",
	...overrides,
});

const rows: ReadonlyArray<TOverviewRow> = [
	row(5, REQUEST_STATUS.OK, 800),
	row(10, REQUEST_STATUS.OK, 1_200, { fallback: true }),
	row(20, REQUEST_STATUS.CACHED, 3, { costMicroIdr: 0 }),
	row(70, REQUEST_STATUS.FAILED, 30_000, { costMicroIdr: 0 }),
	row(75, REQUEST_STATUS.BLOCKED, 2, { costMicroIdr: 0, piiCounts: { [PII_KIND.NIK]: 2 } }),
	row(130, REQUEST_STATUS.OK, 2_000, { stream: true, ttftMs: 400, piiCounts: { [PII_KIND.PHONE]: 1 } }),
];

describe("buildSeries", () => {
	it("builds contiguous hour buckets that start on the hour, even for real timestamps", () => {
		const series = buildSeries(rows, START, START + 24 * MS_PER_HOUR, MS_PER_HOUR);
		expect(A.length(series)).toBe(24);
		A.forEachWithIndex(series, (index, bucket) => {
			expect(bucket.start).toBe(START + index * MS_PER_HOUR);
		});
		expect(A.map(A.take(series, 3), (bucket) => bucket.requests)).toEqual([3, 2, 1]);
		expect(series[1]).toMatchObject({ errors: 1, rejected: 1 });
		expect(series[0]?.p95LatencyMs).toBe(1_200);
	});
});

describe("buildKpis", () => {
	it("separates provider errors from policy refusals and rates the cache on served traffic", () => {
		const kpis = buildKpis(rows, { spentMicro: 5_000_000, budgetIdr: 100 });
		expect(kpis).toMatchObject({
			requests: 6,
			policyRejections: 1,
			cacheHitRate: 0.25,
			piiDetections: 3,
			monthSpendMicroIdr: 5_000_000,
			monthBudgetIdr: 100,
		});
		expect(kpis.errorRate).toBeCloseTo(1 / 6);
		expect(kpis.fallbackRate).toBeCloseTo(1 / 4);
		expect(kpis.p95TtftMs).toBe(400);
	});
});

describe("model usage and PII totals", () => {
	it("groups served traffic by provider and model and totals findings by kind", () => {
		expect(buildModelUsage(rows)).toEqual([
			expect.objectContaining({
				providerId: "openai-sim",
				model: "sim-fast",
				requests: 3,
				spendMicroIdr: 3_000_000,
			}),
		]);
		expect(buildPiiByKind(rows)).toEqual([
			{ kind: PII_KIND.NIK, count: 2 },
			{ kind: PII_KIND.PHONE, count: 1 },
		]);
	});
});
