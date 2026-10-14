import type { TPiiConfidence, TPiiKind, TPiiReason } from "@lge/contracts";
import { A } from "@mobily/ts-belt";

export type TPiiMatch = {
	kind: TPiiKind;
	start: number;
	end: number;
	value: string;
	confidence: TPiiConfidence;
	reason: TPiiReason;
};

export type TDetector = (text: string) => ReadonlyArray<TPiiMatch>;

export const KEYWORD_WINDOW_CHARS = 48;

export const digitsOnly = (value: string): string => value.replace(/\D/g, "");

export const hasKeywordBefore = (
	text: string,
	start: number,
	keywords: ReadonlyArray<RegExp>,
	windowChars: number = KEYWORD_WINDOW_CHARS,
): boolean => {
	const window = text.slice(Math.max(0, start - windowChars), start).toLowerCase();
	return A.some(keywords, (keyword) => keyword.test(window));
};

export const matchesOf = (text: string, pattern: RegExp): ReadonlyArray<RegExpExecArray> => [
	...text.matchAll(pattern),
];
