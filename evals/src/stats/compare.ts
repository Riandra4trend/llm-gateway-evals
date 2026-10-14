import {
	GATE_REASON,
	GATE_VERDICT,
	type TComparison,
	type TGateReason,
	type TGateVerdict,
	type TInterval,
} from "@lge/contracts";
import { A } from "@mobily/ts-belt";
import { match } from "ts-pattern";
import { bootstrapMean, mean, type TBootstrapOptions } from "./bootstrap";

export const TIE_TOLERANCE = 1e-9;

export type TGateDecision = {
	verdict: TGateVerdict;
	reason: TGateReason;
};

export const pairedDifferences = (
	baseline: ReadonlyArray<number>,
	candidate: ReadonlyArray<number>,
): ReadonlyArray<number> => A.zipWith(baseline, candidate, (before, after) => after - before);

export const comparePaired = (
	baseline: ReadonlyArray<number>,
	candidate: ReadonlyArray<number>,
	options: TBootstrapOptions,
): TComparison => {
	const differences = pairedDifferences(baseline, candidate);
	return {
		baselineMean: mean(baseline),
		candidateMean: mean(candidate),
		diff: bootstrapMean(differences, options),
		confidence: options.confidence,
		resamples: options.resamples,
		seed: options.seed,
		wins: A.length(A.filter(differences, (difference) => difference > TIE_TOLERANCE)),
		losses: A.length(A.filter(differences, (difference) => difference < -TIE_TOLERANCE)),
		ties: A.length(A.filter(differences, (difference) => Math.abs(difference) <= TIE_TOLERANCE)),
	};
};

export const decideGate = (diff: TInterval, margin: number, cases: number, minCases: number): TGateDecision =>
	match({ diff, enough: cases >= minCases })
		.with({ enough: false }, () => ({ verdict: GATE_VERDICT.FAIL, reason: GATE_REASON.TOO_FEW_CASES }))
		.when(
			() => diff.low >= -margin,
			() => ({ verdict: GATE_VERDICT.PASS, reason: GATE_REASON.NON_INFERIOR }),
		)
		.when(
			() => diff.high < -margin,
			() => ({ verdict: GATE_VERDICT.FAIL, reason: GATE_REASON.REGRESSION }),
		)
		.otherwise(() => ({ verdict: GATE_VERDICT.FAIL, reason: GATE_REASON.INCONCLUSIVE }));
