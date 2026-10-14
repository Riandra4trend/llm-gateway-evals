import { GATE_REASON, GATE_VERDICT } from "@lge/contracts";
import { A } from "@mobily/ts-belt";
import { describe, expect, it } from "vitest";
import { bootstrapMean, quantile } from "./bootstrap";
import { comparePaired, decideGate } from "./compare";

const options = { resamples: 2_000, confidence: 0.95, seed: 42 };

describe("bootstrapMean", () => {
	it("is reproducible for a given seed", () => {
		const values = [0.1, 0.4, -0.2, 0.3, 0.0, 0.25, 0.5, -0.1];
		expect(bootstrapMean(values, options)).toEqual(bootstrapMean(values, options));
		expect(bootstrapMean(values, { ...options, seed: 7 })).not.toEqual(bootstrapMean(values, options));
	});

	it("collapses to a point when every difference is the same", () => {
		expect(
			bootstrapMean(
				A.makeWithIndex(20, () => 0.25),
				options,
			),
		).toEqual({ mean: 0.25, low: 0.25, high: 0.25 });
	});

	it("brackets the sample mean and excludes zero for a clear shift", () => {
		const shifted = A.makeWithIndex(40, (index) => 0.3 + ((index % 5) - 2) * 0.05);
		const interval = bootstrapMean(shifted, options);
		expect(interval.low).toBeLessThan(interval.mean);
		expect(interval.high).toBeGreaterThan(interval.mean);
		expect(interval.low).toBeGreaterThan(0);
	});

	it("interpolates quantiles between neighbours", () => {
		expect(quantile([0, 10], 0.25)).toBe(2.5);
		expect(quantile([1, 2, 3, 4, 5], 0.5)).toBe(3);
	});
});

describe("comparePaired", () => {
	it("pairs cases and counts wins, losses and ties", () => {
		const result = comparePaired([1, 0.5, 0, 1], [1, 1, 0.5, 0.75], options);
		expect(result).toMatchObject({ baselineMean: 0.625, candidateMean: 0.8125, wins: 2, losses: 1, ties: 1 });
		expect(result.diff.mean).toBeCloseTo(0.1875);
	});
});

describe("decideGate", () => {
	it("passes only when the lower bound stays above the negative margin", () => {
		expect(decideGate({ mean: 0, low: -0.01, high: 0.02 }, 0.02, 30, 10)).toEqual({
			verdict: GATE_VERDICT.PASS,
			reason: GATE_REASON.NON_INFERIOR,
		});
		expect(decideGate({ mean: -0.01, low: -0.05, high: 0.03 }, 0.02, 30, 10)).toEqual({
			verdict: GATE_VERDICT.FAIL,
			reason: GATE_REASON.INCONCLUSIVE,
		});
		expect(decideGate({ mean: -0.2, low: -0.3, high: -0.1 }, 0.02, 30, 10)).toEqual({
			verdict: GATE_VERDICT.FAIL,
			reason: GATE_REASON.REGRESSION,
		});
	});

	it("fails a dataset that is too small whatever the interval says", () => {
		expect(decideGate({ mean: 0.5, low: 0.4, high: 0.6 }, 0.02, 5, 10).reason).toBe(
			GATE_REASON.TOO_FEW_CASES,
		);
	});
});
