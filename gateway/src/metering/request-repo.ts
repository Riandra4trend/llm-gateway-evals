import type { TMonthWindow, TRequestFilter } from "@lge/contracts";
import { A, D } from "@mobily/ts-belt";
import { asFlag, integer, type TDatabase, type TRow, text } from "../platform/sqlite";
import { type TRequestRecord, type TRequestWithKey, toRequestRecord } from "./request-record";

export type TRequestPageResult = {
	items: ReadonlyArray<TRequestWithKey>;
	nextCursor: string | null;
	total: number;
};

export type TRequestRepo = {
	insert: (record: TRequestRecord) => void;
	page: (filter: TRequestFilter) => TRequestPageResult;
	detail: (id: string) => TRequestWithKey | null;
	monthSpend: (keyId: string, window: TMonthWindow) => number;
	countsSince: (since: number) => ReadonlyMap<string, number>;
};

type TWhere = { sql: string; params: ReadonlyArray<string | number> };

const JOINED = `SELECT r.*, k.name AS key_name, k.team AS team FROM requests r JOIN api_keys k ON k.id = r.key_id`;
const CURSOR_SEPARATOR = ":";
const LIKE_WILDCARD = "%";

const filterClauses = (filter: TRequestFilter): ReadonlyArray<TWhere> => [
	...(filter.status === undefined ? [] : [{ sql: "r.status = ?", params: [filter.status] }]),
	...(filter.keyId === undefined ? [] : [{ sql: "r.key_id = ?", params: [filter.keyId] }]),
	...(filter.pii === undefined ? [] : [{ sql: "r.pii_total > 0", params: [] }]),
	...(filter.q === undefined || filter.q.trim() === ""
		? []
		: [
				{
					sql: "(r.id LIKE ? OR r.alias LIKE ? OR r.model LIKE ? OR r.provider_id LIKE ? OR k.name LIKE ?)",
					params: A.makeWithIndex(5, () => LIKE_WILDCARD + filter.q?.trim() + LIKE_WILDCARD),
				},
			]),
];

const cursorClause = (cursor: string | undefined): ReadonlyArray<TWhere> => {
	const [ts, id] = cursor?.split(CURSOR_SEPARATOR) ?? [];
	return ts === undefined || id === undefined || Number.isNaN(Number(ts))
		? []
		: [{ sql: "(r.ts < ? OR (r.ts = ? AND r.id < ?))", params: [Number(ts), Number(ts), id] }];
};

const combine = (clauses: ReadonlyArray<TWhere>): TWhere => ({
	sql: A.isEmpty(clauses)
		? ""
		: ` WHERE ${A.join(
				A.map(clauses, (clause) => clause.sql),
				" AND ",
			)}`,
	params: A.flat(A.map(clauses, (clause) => clause.params)),
});

export const createRequestRepo = (db: TDatabase): TRequestRepo => ({
	insert: (record: TRequestRecord): void => {
		db.prepare(
			`INSERT INTO requests (id, ts, key_id, alias, provider_id, model, stream, status, http_status, error_code,
			cache_hit, input_tokens, output_tokens, usage_estimated, cost_micro_idr, latency_ms, ttft_ms, attempts, fallback,
			pii_mode, pii_counts, pii_total, prompt_preview, response_preview, trace_id)
			VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
		).run(
			record.id,
			record.ts,
			record.keyId,
			record.alias,
			record.providerId,
			record.model,
			asFlag(record.stream),
			record.status,
			record.httpStatus,
			record.errorCode,
			asFlag(record.cacheHit),
			record.inputTokens,
			record.outputTokens,
			asFlag(record.usageEstimated),
			record.costMicroIdr,
			record.latencyMs,
			record.ttftMs,
			record.attempts,
			asFlag(record.fallback),
			record.piiMode,
			JSON.stringify(record.piiCounts),
			A.reduce(D.values(record.piiCounts as Record<string, number>), 0, (sum, count) => sum + count),
			record.promptPreview,
			record.responsePreview,
			record.traceId,
		);
	},
	page: (filter: TRequestFilter): TRequestPageResult => {
		const filtered = combine(filterClauses(filter));
		const paged = combine([...filterClauses(filter), ...cursorClause(filter.cursor)]);
		const rows = db
			.prepare(`${JOINED}${paged.sql} ORDER BY r.ts DESC, r.id DESC LIMIT ?`)
			.all(...paged.params, filter.limit + 1) as ReadonlyArray<TRow>;
		const items = A.map(A.take(rows, filter.limit), toRequestRecord);
		const last = A.last(items);
		const counted = db
			.prepare(`SELECT COUNT(*) AS total FROM requests r JOIN api_keys k ON k.id = r.key_id${filtered.sql}`)
			.get(...filtered.params) as TRow;
		return {
			items,
			nextCursor: A.length(rows) > filter.limit && last ? `${last.ts}${CURSOR_SEPARATOR}${last.id}` : null,
			total: integer(counted, "total"),
		};
	},
	detail: (id: string): TRequestWithKey | null => {
		const row = db.prepare(`${JOINED} WHERE r.id = ?`).get(id) as TRow | undefined;
		return row === undefined ? null : toRequestRecord(row);
	},
	monthSpend: (keyId: string, window: TMonthWindow): number =>
		integer(
			db
				.prepare(
					"SELECT COALESCE(SUM(cost_micro_idr), 0) AS spent FROM requests WHERE key_id = ? AND ts >= ? AND ts < ?",
				)
				.get(keyId, window.start, window.end) as TRow,
			"spent",
		),
	countsSince: (since: number): ReadonlyMap<string, number> =>
		new Map(
			A.map(
				db
					.prepare("SELECT key_id, COUNT(*) AS total FROM requests WHERE ts >= ? GROUP BY key_id")
					.all(since) as ReadonlyArray<TRow>,
				(row): [string, number] => [text(row, "key_id"), integer(row, "total")],
			),
		),
});
