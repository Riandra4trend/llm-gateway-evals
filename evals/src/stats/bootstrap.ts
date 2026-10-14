import type { TInterval } from "@lge/contracts";
import { createRandom } from "@lge/gateway";
import { A } from "@mobily/ts-belt";

export type TBootstrapOptions = {
	resamples: number;
	confidence: number;
	seed: number;
};

export const mean = (values: ReadonlyArray<number>): number =>
	A.isEmpty(values) ? 0 : A.reduce(values, 0, (sum, value) => sum + value) / A.length(values);

export const quantile = (sorted: ReadonlyArray<number>, fraction: number): number => {
	if (A.isEmpty(sorted)) {
		return 0;
	}
	const position = fraction * (A.length(sorted) - 1);
	const lower = Math.floor(position);
	const upper = Math.ceil(position);
	const low = A.get(sorted, lower) ?? 0;
	const high = A.get(sorted, upper) ?? low;
	return low + (high - low) * (position - lower);
};

export const bootstrapMean = (values: ReadonlyArray<number>, options: TBootstrapOptions): TInterval => {
	const count = A.length(values);
	if (count === 0) {
		return { mean: 0, low: 0, high: 0 };
	}
	const random = createRandom(options.seed);
	const resampledMeans = A.makeWithIndex(options.resamples, () =>
		mean(A.makeWithIndex(count, () => A.get(values, Math.floor(random() * count)) ?? 0)),
	);
	const sorted = A.sort(resampledMeans, (left, right) => left - right);
	const tail = (1 - options.confidence) / 2;
	return { mean: mean(values), low: quantile(sorted, tail), high: quantile(sorted, 1 - tail) };
};
