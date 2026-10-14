import { SPAN_STATUS, type TSpan } from "@lge/contracts";
import { A } from "@mobily/ts-belt";
import { z } from "zod";
import type { TSpanAttributes, TSpanRecord } from "../observability/tracer";
import {
	inTransaction,
	integer,
	json,
	optionalText,
	type TDatabase,
	type TRow,
	text,
} from "../platform/sqlite";

export type TSpanRepo = {
	insertMany: (spans: ReadonlyArray<TSpanRecord>) => void;
	listByTrace: (traceId: string) => ReadonlyArray<TSpan>;
};

const statusSchema = z.enum(SPAN_STATUS);

export const createSpanRepo = (db: TDatabase): TSpanRepo => ({
	insertMany: (spans: ReadonlyArray<TSpanRecord>): void => {
		const insert = db.prepare(
			`INSERT INTO spans (span_id, trace_id, parent_span_id, name, start_ms, end_ms, status, attributes)
			VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
		);
		inTransaction(db, (): void => {
			A.forEach(spans, (span) => {
				insert.run(
					span.spanId,
					span.traceId,
					span.parentSpanId,
					span.name,
					span.startMs,
					span.endMs,
					span.status,
					JSON.stringify(span.attributes),
				);
			});
		});
	},
	listByTrace: (traceId: string): ReadonlyArray<TSpan> =>
		A.map(
			db
				.prepare("SELECT * FROM spans WHERE trace_id = ? ORDER BY start_ms, rowid")
				.all(traceId) as ReadonlyArray<TRow>,
			(row): TSpan => ({
				spanId: text(row, "span_id"),
				parentSpanId: optionalText(row, "parent_span_id"),
				name: text(row, "name"),
				startMs: integer(row, "start_ms"),
				endMs: integer(row, "end_ms"),
				status: statusSchema.parse(text(row, "status")),
				attributes: { ...json<TSpanAttributes>(row, "attributes", {}) },
			}),
		),
});
