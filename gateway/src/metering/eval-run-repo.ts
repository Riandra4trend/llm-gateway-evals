import { evalReportSchema, evalSummarySchema, type TEvalReport, type TEvalSummary } from "@lge/contracts";
import { A } from "@mobily/ts-belt";
import type { TDatabase, TRow } from "../platform/sqlite";
import { text } from "../platform/sqlite";

export type TEvalRunRepo = {
	insert: (report: TEvalReport) => void;
	list: (limit: number) => ReadonlyArray<TEvalSummary>;
	find: (id: string) => TEvalReport | null;
};

export const summaryOf = (report: TEvalReport): TEvalSummary =>
	evalSummarySchema.parse({
		id: report.id,
		createdAt: report.createdAt,
		dataset: report.dataset,
		baseline: report.baseline,
		candidate: report.candidate,
		margin: report.margin,
		comparison: report.comparison,
		verdict: report.verdict,
		reason: report.reason,
	});

export const createEvalRunRepo = (db: TDatabase): TEvalRunRepo => ({
	insert: (report: TEvalReport): void => {
		db.prepare(
			"INSERT OR REPLACE INTO eval_runs (id, created_at, dataset, verdict, summary, report) VALUES (?, ?, ?, ?, ?, ?)",
		).run(
			report.id,
			report.createdAt,
			report.dataset.name,
			report.verdict,
			JSON.stringify(summaryOf(report)),
			JSON.stringify(report),
		);
	},
	list: (limit: number): ReadonlyArray<TEvalSummary> =>
		A.map(
			db
				.prepare("SELECT summary FROM eval_runs ORDER BY created_at DESC LIMIT ?")
				.all(limit) as ReadonlyArray<TRow>,
			(row) => evalSummarySchema.parse(JSON.parse(text(row, "summary"))),
		),
	find: (id: string): TEvalReport | null => {
		const row = db.prepare("SELECT report FROM eval_runs WHERE id = ?").get(id) as TRow | undefined;
		return row === undefined ? null : evalReportSchema.parse(JSON.parse(text(row, "report")));
	},
});
