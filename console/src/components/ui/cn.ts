import { A, G } from "@mobily/ts-belt";

export const cn = (...classes: ReadonlyArray<string | false | null | undefined>): string =>
	A.join(
		A.filter(classes, (value): value is string => G.isString(value) && value !== ""),
		" ",
	);

export const TONE = {
	NEUTRAL: "neutral",
	PASS: "pass",
	FAIL: "fail",
	WARN: "warn",
	ACCENT: "accent",
	INFO: "info",
} as const;
export type TTone = (typeof TONE)[keyof typeof TONE];
