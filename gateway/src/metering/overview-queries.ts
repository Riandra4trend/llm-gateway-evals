import {
	KEY_STATUS,
	MS_PER_DAY,
	MS_PER_HOUR,
	OVERVIEW_WINDOW,
	REQUEST_STATUS,
	type TOverview,
	type TOverviewWindow,
	type TTeamSpend,
	WIB_OFFSET_MS,
	wibMonthWindow,
} from "@lge/contracts";
import { A } from "@mobily/ts-belt";
import { match } from "ts-pattern";
import { z } from "zod";
import type { TPiiCounts } from "../pii/guard";
import {
	flag,
	integer,
	json,
	optionalInteger,
	optionalText,
	type TDatabase,
	type TRow,
	text,
} from "../platform/sqlite";
import type { TKeyRecord } from "./key-repo";
import {
	buildKpis,
	buildModelUsage,
	buildPiiByKind,
	buildSeries,
	buildStatusCounts,
	type TOverviewRow,
} from "./overview-builder";
import { sumBy } from "./stats";

const statusSchema = z.enum(REQUEST_STATUS);

const windowSpec = (window: TOverviewWindow): { durationMs: number; bucketMs: number } =>
	match(window)
		.with(OVERVIEW_WINDOW.DAY, () => ({ durationMs: MS_PER_DAY, bucketMs: MS_PER_HOUR }))
		.with(OVERVIEW_WINDOW.WEEK, () => ({ durationMs: 7 * MS_PER_DAY, bucketMs: 6 * MS_PER_HOUR }))
		.exhaustive();

const toRow = (row: TRow): TOverviewRow => ({
	ts: integer(row, "ts"),
	status: statusSchema.parse(text(row, "status")),
	latencyMs: integer(row, "latency_ms"),
	ttftMs: optionalInteger(row, "ttft_ms"),
	stream: flag(row, "stream"),
	fallback: flag(row, "fallback"),
	costMicroIdr: integer(row, "cost_micro_idr"),
	piiCounts: json<TPiiCounts>(row, "pii_counts", {}),
	inputTokens: integer(row, "input_tokens"),
	outputTokens: integer(row, "output_tokens"),
	providerId: optionalText(row, "provider_id"),
	model: optionalText(row, "model"),
	team: text(row, "team"),
});

const alignedEnd = (now: number, bucketMs: number): number => {
	const shifted = now + WIB_OFFSET_MS;
	return shifted - (shifted % bucketMs) + bucketMs - WIB_OFFSET_MS;
};

export const buildOverview = (
	db: TDatabase,
	keys: ReadonlyArray<TKeyRecord>,
	window: TOverviewWindow,
	now: number,
): TOverview => {
	const spec = windowSpec(window);
	const to = alignedEnd(now, spec.bucketMs);
	const from = to - spec.durationMs;
	const rows = A.map(
		db
			.prepare(
				`SELECT r.ts, r.status, r.latency_ms, r.ttft_ms, r.stream, r.fallback, r.cost_micro_idr, r.pii_counts,
				r.input_tokens, r.output_tokens, r.provider_id, r.model, k.team
				FROM requests r JOIN api_keys k ON k.id = r.key_id WHERE r.ts >= ? AND r.ts < ?`,
			)
			.all(from, to) as ReadonlyArray<TRow>,
		toRow,
	);
	const month = wibMonthWindow(now);
	const monthSpend = new Map(
		A.map(
			db
				.prepare(
					`SELECT k.team AS team, COALESCE(SUM(r.cost_micro_idr), 0) AS spent
					FROM requests r JOIN api_keys k ON k.id = r.key_id WHERE r.ts >= ? AND r.ts < ? GROUP BY k.team`,
				)
				.all(month.start, month.end) as ReadonlyArray<TRow>,
			(row): [string, number] => [text(row, "team"), integer(row, "spent")],
		),
	);
	const activeKeys = A.filter(keys, (key) => key.status === KEY_STATUS.ACTIVE);
	const teams = A.uniq(A.map(keys, (key) => key.team));
	const byTeam = A.sortBy(
		A.map(
			teams,
			(team): TTeamSpend => ({
				team,
				requests: A.length(A.filter(rows, (row) => row.team === team)),
				spendMicroIdr: sumBy(
					A.filter(rows, (row) => row.team === team),
					(row) => row.costMicroIdr,
				),
				monthSpendMicroIdr: monthSpend.get(team) ?? 0,
				monthBudgetIdr: sumBy(
					A.filter(activeKeys, (key) => key.team === team),
					(key) => key.monthlyBudgetIdr,
				),
			}),
		),
		(entry) => -entry.monthSpendMicroIdr,
	);
	return {
		window,
		from,
		to,
		bucketMs: spec.bucketMs,
		kpis: buildKpis(rows, {
			spentMicro: sumBy([...monthSpend.values()], (value) => value),
			budgetIdr: sumBy(activeKeys, (key) => key.monthlyBudgetIdr),
		}),
		series: buildSeries(rows, from, to, spec.bucketMs),
		byTeam,
		byModel: buildModelUsage(rows),
		statusCounts: buildStatusCounts(rows),
		piiByKind: buildPiiByKind(rows),
	};
};
