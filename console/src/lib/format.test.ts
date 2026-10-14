import { describe, expect, it } from "vitest";
import { fill, formatDuration, formatPercent, formatRupiahMicro, formatSigned } from "./format";

const SPACE = /\s/g;
const normalise = (text: string): string => text.replace(SPACE, " ");

describe("formatRupiahMicro", () => {
	it("shows whole Rupiah with Indonesian grouping for larger amounts", () => {
		expect(normalise(formatRupiahMicro(1_234_567_000_000))).toBe("Rp 1.234.567");
	});

	it("keeps two decimals below one hundred Rupiah so tiny per-request costs stay visible", () => {
		expect(normalise(formatRupiahMicro(12_300_000))).toBe("Rp 12,30");
		expect(normalise(formatRupiahMicro(0))).toBe("Rp 0,00");
	});
});

describe("formatDuration", () => {
	it("uses milliseconds below a second and seconds above", () => {
		expect(formatDuration(845.4)).toBe("845 ms");
		expect(formatDuration(3_120)).toBe("3.12 s");
	});

	it("shows a dash when the value is missing", () => {
		expect(formatDuration(null)).toBe("-");
	});
});

describe("formatSigned and formatPercent", () => {
	it("prefixes positive changes with a plus sign", () => {
		expect(formatSigned(0.5)).toBe("+0.500");
		expect(formatSigned(-0.078125)).toBe("-0.078");
		expect(formatSigned(0)).toBe("0.000");
	});

	it("formats ratios as percentages", () => {
		expect(formatPercent(0.176)).toBe("17.6%");
		expect(formatPercent(0.8, 0)).toBe("80%");
	});
});

describe("fill", () => {
	it("replaces known placeholders and leaves unknown ones untouched", () => {
		expect(fill("{shown} of {total} requests", { shown: 50, total: "3,903" })).toBe("50 of 3,903 requests");
		expect(fill("{known} {unknown}", { known: "a" })).toBe("a {unknown}");
	});
});
