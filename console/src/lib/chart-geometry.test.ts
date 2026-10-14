import { describe, expect, it } from "vitest";
import { labelStep, linePath, nearestIndex, tickValues, topRoundedBar } from "./chart-geometry";
import { spreadLabels, type TLineMark } from "./line-layout";

describe("tickValues", () => {
	it("picks steps of 1, 2 or 5 times a power of ten so request counts stay whole", () => {
		expect(tickValues(125, 4)).toEqual([0, 50, 100, 150]);
		expect(tickValues(7, 4)).toEqual([0, 2, 4, 6, 8]);
		expect(tickValues(5_400, 4)).toEqual([0, 2_000, 4_000, 6_000]);
	});

	it("still draws an axis when every value is zero", () => {
		expect(tickValues(0, 4)).toEqual([0, 0.5, 1]);
	});
});

describe("labelStep", () => {
	it("keeps the requested step when there is room", () => {
		expect(labelStep(3, 24, 960)).toBe(3);
	});

	it("thins labels on narrow charts using multiples of the requested step", () => {
		expect(labelStep(3, 24, 260)).toBe(6);
	});
});

describe("linePath", () => {
	it("lifts the pen over missing points so gaps stay visible", () => {
		expect(linePath([[0, 10], [10, 20], null, [30, 5]])).toBe("M0,10 L10,20 M30,5");
	});
});

describe("topRoundedBar", () => {
	it("never rounds more than the bar is tall", () => {
		expect(topRoundedBar(0, 10, 20, 2, 4)).toBe("M0,12 V12 Q0,10 2,10 H18 Q20,10 20,12 V12 Z");
	});
});

describe("nearestIndex", () => {
	it("clamps the hovered band into range", () => {
		expect(nearestIndex(5, 40, 20, 10)).toBe(0);
		expect(nearestIndex(95, 40, 20, 10)).toBe(2);
		expect(nearestIndex(999, 40, 20, 10)).toBe(9);
	});
});

const mark = (key: string, y: number): TLineMark => ({
	key,
	label: key,
	path: "",
	stroke: "",
	dot: "",
	end: { x: 100, y },
	labelY: null,
});

describe("spreadLabels", () => {
	it("pushes end labels apart when the last points nearly overlap", () => {
		const spread = spreadLabels([mark("p95", 100), mark("p50", 104)]);
		const p95 = spread[0]?.labelY ?? 0;
		const p50 = spread[1]?.labelY ?? 0;
		expect(p95).toBe(100);
		expect(p50 - p95).toBeGreaterThanOrEqual(11);
	});
});
