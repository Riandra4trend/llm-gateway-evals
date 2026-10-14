import { GATE_REASON, type TEvalReport } from "@lge/contracts";
import { A } from "@mobily/ts-belt";
import { match } from "ts-pattern";
import { CLI_MESSAGE } from "../messages/cli/message";
import { fillMessage } from "../messages/grades/message";
import type { TSuite } from "../suite";

const DECIMALS = 3;
const PERCENT = 100;

export const signed = (value: number): string =>
	(value >= 0 ? CLI_MESSAGE.PLUS : "") + value.toFixed(DECIMALS);

const verdictLine = (report: TEvalReport, suite: TSuite): string =>
	match(report.reason)
		.with(GATE_REASON.NON_INFERIOR, () =>
			fillMessage(CLI_MESSAGE.VERDICT_NON_INFERIOR, { margin: report.margin }),
		)
		.with(GATE_REASON.REGRESSION, () =>
			fillMessage(CLI_MESSAGE.VERDICT_REGRESSION, { margin: report.margin }),
		)
		.with(GATE_REASON.INCONCLUSIVE, () =>
			fillMessage(CLI_MESSAGE.VERDICT_INCONCLUSIVE, { margin: report.margin }),
		)
		.with(GATE_REASON.TOO_FEW_CASES, () =>
			fillMessage(CLI_MESSAGE.VERDICT_TOO_FEW_CASES, {
				cases: report.dataset.cases,
				minimum: suite.minCases,
			}),
		)
		.exhaustive();

export const formatReport = (
	command: string,
	report: TEvalReport,
	suite: TSuite,
	samples: number,
): ReadonlyArray<string> => [
	fillMessage(CLI_MESSAGE.HEADER, {
		command,
		dataset: report.dataset.name,
		cases: report.dataset.cases,
		samples,
	}),
	fillMessage(CLI_MESSAGE.BASELINE, {
		label: report.baseline.label,
		mean: report.comparison.baselineMean.toFixed(DECIMALS),
	}),
	fillMessage(CLI_MESSAGE.CANDIDATE, {
		label: report.candidate.label,
		mean: report.comparison.candidateMean.toFixed(DECIMALS),
	}),
	fillMessage(CLI_MESSAGE.DIFF, {
		diff: signed(report.comparison.diff.mean),
		confidence: Math.round(report.comparison.confidence * PERCENT),
		low: signed(report.comparison.diff.low),
		high: signed(report.comparison.diff.high),
		resamples: report.comparison.resamples,
		seed: report.comparison.seed,
	}),
	fillMessage(CLI_MESSAGE.RECORD, {
		wins: report.comparison.wins,
		losses: report.comparison.losses,
		ties: report.comparison.ties,
	}),
	...A.map(report.graders, (grader) =>
		fillMessage(CLI_MESSAGE.GRADER, {
			kind:
				grader.subject === null
					? grader.kind
					: fillMessage(CLI_MESSAGE.GRADER_SUBJECT, { kind: grader.kind, subject: grader.subject }),
			baseline: grader.baselineMean.toFixed(DECIMALS),
			candidate: grader.candidateMean.toFixed(DECIMALS),
			diff: signed(grader.diff.mean),
		}),
	),
	verdictLine(report, suite),
];
