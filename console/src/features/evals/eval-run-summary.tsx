import type { TCaseResult, TEvalReport } from "@lge/contracts";
import type { FC, ReactElement } from "react";
import { IntervalChart } from "../../components/charts/interval-chart";
import { Badge } from "../../components/ui/badge";
import { KpiTile } from "../../components/ui/kpi-tile";
import { Panel } from "../../components/ui/panel";
import { intervalRows, variantTotals } from "../../lib/eval-view";
import { fill, formatDuration, formatInteger, formatRupiahMicro, formatSigned } from "../../lib/format";
import { verdictTone } from "../../lib/tones";
import { EVALS_MESSAGE } from "../../messages/evals/message";
import { GATE_REASON_LABEL, VERDICT_LABEL } from "../../messages/labels/message";

export type TEvalRunSummaryProps = {
	report: TEvalReport;
};

const SCORE_DIGITS = 3;
const MARGIN_DIGITS = 2;

const variantNote = (report: TEvalReport, pick: (result: TCaseResult) => TCaseResult["baseline"]): string => {
	const totals = variantTotals(report.cases, pick);
	return fill(EVALS_MESSAGE.VARIANT_NOTE, {
		cost: formatRupiahMicro(totals.costMicro),
		latency: formatDuration(totals.medianLatencyMs),
	});
};

export const EvalRunSummary: FC<TEvalRunSummaryProps> = (props): ReactElement => {
	const comparison = props.report.comparison;
	return (
		<div className="space-y-4">
			<div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
				<KpiTile
					label={EVALS_MESSAGE.BASELINE}
					value={comparison.baselineMean.toFixed(SCORE_DIGITS)}
					note={variantNote(props.report, (result) => result.baseline)}
				>
					<p className="mt-0.5 truncate font-mono text-[11px] text-ink-2">{props.report.baseline.label}</p>
				</KpiTile>
				<KpiTile
					label={EVALS_MESSAGE.CANDIDATE}
					value={comparison.candidateMean.toFixed(SCORE_DIGITS)}
					note={variantNote(props.report, (result) => result.candidate)}
				>
					<p className="mt-0.5 truncate font-mono text-[11px] text-ink-2">{props.report.candidate.label}</p>
				</KpiTile>
				<KpiTile
					label={EVALS_MESSAGE.DIFFERENCE}
					value={formatSigned(comparison.diff.mean)}
					note={fill(EVALS_MESSAGE.RESAMPLES, {
						resamples: formatInteger(comparison.resamples),
						seed: comparison.seed,
					})}
				>
					<p className="tabular mt-0.5 text-[11px] text-ink-2">
						{fill(EVALS_MESSAGE.INTERVAL, {
							low: formatSigned(comparison.diff.low),
							high: formatSigned(comparison.diff.high),
						})}
					</p>
				</KpiTile>
				<KpiTile
					label={EVALS_MESSAGE.VERDICT_TITLE}
					value={VERDICT_LABEL[props.report.verdict]}
					note={fill(EVALS_MESSAGE.RECORD, {
						wins: comparison.wins,
						losses: comparison.losses,
						ties: comparison.ties,
					})}
				>
					<Badge tone={verdictTone(props.report.verdict)} className="mt-1">
						{GATE_REASON_LABEL[props.report.reason]}
					</Badge>
				</KpiTile>
			</div>
			<Panel title={EVALS_MESSAGE.INTERVAL_TITLE} subtitle={EVALS_MESSAGE.INTERVAL_HINT}>
				<IntervalChart
					caption={EVALS_MESSAGE.INTERVAL_TITLE}
					rows={intervalRows(props.report)}
					margin={props.report.margin}
					marginLabel={EVALS_MESSAGE.MARGIN}
					zeroLabel={EVALS_MESSAGE.ZERO}
					intervalLabel={EVALS_MESSAGE.DIFFERENCE}
				/>
				<p className="mt-3 text-[11px] text-ink-3">
					{fill(EVALS_MESSAGE.VERDICT_RULE, { margin: formatSigned(-props.report.margin, MARGIN_DIGITS) })}
				</p>
			</Panel>
		</div>
	);
};
