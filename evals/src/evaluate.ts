import { randomBytes } from "node:crypto";
import {
	GRADER_KIND,
	type TCaseResult,
	type TEvalReport,
	type TGraderComparison,
	type TSampleResult,
	type TVariant,
} from "@lge/contracts";
import { A } from "@mobily/ts-belt";
import { match } from "ts-pattern";
import type { TDataset } from "./dataset";
import { EEvalInput, EVAL_ISSUE } from "./eval-errors";
import { CLI_MESSAGE } from "./messages/cli/message";
import { fillMessage } from "./messages/grades/message";
import { inSequence, runVariant } from "./runner";
import { bootstrapMean, mean } from "./stats/bootstrap";
import { comparePaired, decideGate, pairedDifferences } from "./stats/compare";
import type { TGraderConfig, TSuite } from "./suite";
import type { TEvalTarget, TVariantSpec } from "./target/target-types";

export type TVariantRequest = {
	reference: string;
	model: string | undefined;
};

export type TEvaluateOptions = {
	target: TEvalTarget;
	suite: TSuite;
	dataset: TDataset;
	baseline: TVariantRequest;
	candidate: TVariantRequest;
	margin: number;
	samples: number;
	resamples: number;
	confidence: number;
	seed: number;
	now: () => number;
};

const RUN_PREFIX = "run_";
const HEX = "hex";
const REFERENCE_SEPARATOR = "@";

export const parseReference = (
	reference: string,
	fallbackPrompt: string,
): { prompt: string; ref: string } => {
	const [prompt, ref] = reference.includes(REFERENCE_SEPARATOR)
		? reference.split(REFERENCE_SEPARATOR)
		: [fallbackPrompt, reference];
	if (prompt === undefined || prompt === "" || ref === undefined || ref === "") {
		throw new EEvalInput(EVAL_ISSUE.UNKNOWN_VARIANT, { reference });
	}
	return { prompt, ref };
};

const resolveVariant = async (options: TEvaluateOptions, request: TVariantRequest): Promise<TVariantSpec> => {
	const { prompt, ref } = parseReference(request.reference, options.suite.prompt);
	const promptVersion = await options.target.resolveVersion(prompt, ref);
	const model = request.model ?? options.suite.model;
	return {
		label: fillMessage(CLI_MESSAGE.VARIANT_LABEL, { prompt, version: promptVersion, model }),
		model,
		prompt,
		promptVersion,
	};
};

const subjectOf = (grader: TGraderConfig): string | null =>
	match(grader)
		.with({ kind: GRADER_KIND.EXACT }, (exact) => exact.field ?? exact.expectedKey)
		.otherwise(() => null);

const graderComparisons = (
	options: TEvaluateOptions,
	baseline: ReadonlyArray<TSampleResult>,
	candidate: ReadonlyArray<TSampleResult>,
): ReadonlyArray<TGraderComparison> =>
	A.mapWithIndex(options.suite.graders, (index, grader) => {
		const before = A.map(baseline, (sample) => A.get(sample.grades, index)?.score ?? 0);
		const after = A.map(candidate, (sample) => A.get(sample.grades, index)?.score ?? 0);
		return {
			kind: grader.kind,
			subject: subjectOf(grader),
			baselineMean: mean(before),
			candidateMean: mean(after),
			diff: bootstrapMean(pairedDifferences(before, after), {
				resamples: options.resamples,
				confidence: options.confidence,
				seed: options.seed + index + 1,
			}),
		};
	});

export const evaluate = async (options: TEvaluateOptions): Promise<TEvalReport> => {
	const [baselineSpec, candidateSpec] = await inSequence([options.baseline, options.candidate], (request) =>
		resolveVariant(options, request),
	);
	const baselineVariant = baselineSpec as TVariantSpec;
	const candidateVariant = candidateSpec as TVariantSpec;
	const baseline = await runVariant(
		options.target,
		options.suite,
		options.dataset.cases,
		baselineVariant,
		options.samples,
	);
	const candidate = await runVariant(
		options.target,
		options.suite,
		options.dataset.cases,
		candidateVariant,
		options.samples,
	);
	const scores = (samples: ReadonlyArray<TSampleResult>): ReadonlyArray<number> =>
		A.map(samples, (sample) => sample.score);
	const comparison = comparePaired(scores(baseline), scores(candidate), options);
	const decision = decideGate(
		comparison.diff,
		options.margin,
		A.length(options.dataset.cases),
		options.suite.minCases,
	);
	const toVariant = (spec: TVariantSpec): TVariant => ({
		label: spec.label,
		model: spec.model,
		prompt: spec.prompt,
		promptVersion: spec.promptVersion,
	});
	const cases: ReadonlyArray<TCaseResult> = A.zipWith(
		A.zip(options.dataset.cases, baseline),
		candidate,
		([evalCase, before], after) => ({
			caseId: evalCase.id,
			baseline: before,
			candidate: after,
			diff: after.score - before.score,
		}),
	);
	return {
		id: RUN_PREFIX + randomBytes(6).toString(HEX),
		createdAt: options.now(),
		dataset: {
			name: options.dataset.name,
			cases: A.length(options.dataset.cases),
			sha256: options.dataset.sha256,
		},
		baseline: toVariant(baselineVariant),
		candidate: toVariant(candidateVariant),
		margin: options.margin,
		comparison,
		verdict: decision.verdict,
		reason: decision.reason,
		graders: graderComparisons(options, baseline, candidate),
		cases,
		judge: A.some(options.suite.graders, (grader) => grader.kind === GRADER_KIND.LLM_JUDGE)
			? options.suite.judgeModel
			: null,
	};
};
