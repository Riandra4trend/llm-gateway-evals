import { GRADE_NOTE, type TGrade, type TSampleResult } from "@lge/contracts";
import { A } from "@mobily/ts-belt";
import type { TEvalCase } from "./dataset";
import { buildGrader, type TJudge } from "./graders";
import { fillMessage, GRADE_MESSAGE } from "./messages/grades/message";
import { mean } from "./stats/bootstrap";
import type { TGraderConfig, TSuite } from "./suite";
import type { TEvalTarget, TVariantSpec } from "./target/target-types";

type TWeightedGrader = {
	config: TGraderConfig;
	grade: ReturnType<typeof buildGrader>;
};

export const inSequence = <T, R>(
	items: ReadonlyArray<T>,
	run: (item: T, index: number) => Promise<R>,
): Promise<ReadonlyArray<R>> =>
	A.reduceWithIndex(items, Promise.resolve([] as ReadonlyArray<R>), async (previous, item, index) =>
		A.append(await previous, await run(item, index)),
	);

const failedGrades = (graders: ReadonlyArray<TWeightedGrader>, code: string): ReadonlyArray<TGrade> =>
	A.map(graders, (grader) => ({
		kind: grader.config.kind,
		score: 0,
		passed: false,
		note: GRADE_NOTE.TARGET_ERROR,
		detail: fillMessage(GRADE_MESSAGE.TARGET_ERROR, { code }),
	}));

export const weightedScore = (
	graders: ReadonlyArray<TWeightedGrader>,
	grades: ReadonlyArray<TGrade>,
): number => {
	const pairs = A.zip(graders, grades);
	const totalWeight = A.reduce(pairs, 0, (sum, [grader]) => sum + grader.config.weight);
	return totalWeight === 0
		? 0
		: A.reduce(pairs, 0, (sum, [grader, grade]) => sum + grader.config.weight * grade.score) / totalWeight;
};

const runSample = async (
	target: TEvalTarget,
	graders: ReadonlyArray<TWeightedGrader>,
	variant: TVariantSpec,
	evalCase: TEvalCase,
	judge: TJudge,
): Promise<TSampleResult> => {
	const completion = await target.complete(variant, evalCase.vars);
	const grades =
		completion.errorCode === null
			? await inSequence(graders, (grader) => grader.grade({ evalCase, output: completion.output, judge }))
			: failedGrades(graders, completion.errorCode);
	return {
		output: completion.output,
		score: weightedScore(graders, grades),
		grades,
		latencyMs: completion.latencyMs,
		costMicroIdr: completion.costMicroIdr,
		errorCode: completion.errorCode,
	};
};

export const runVariant = async (
	target: TEvalTarget,
	suite: TSuite,
	cases: ReadonlyArray<TEvalCase>,
	variant: TVariantSpec,
	samples: number,
): Promise<ReadonlyArray<TSampleResult>> => {
	const graders = A.map(suite.graders, (config) => ({ config, grade: buildGrader(config) }));
	return inSequence(cases, async (evalCase) => {
		const runs = await inSequence(
			A.makeWithIndex(samples, (index) => index),
			() => runSample(target, graders, variant, evalCase, target.judge),
		);
		const first = A.head(runs) as TSampleResult;
		return { ...first, score: mean(A.map(runs, (run) => run.score)) };
	});
};
