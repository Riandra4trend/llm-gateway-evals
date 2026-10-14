import { mapPresent, PII_CONFIDENCE, PII_KIND, PII_REASON } from "@lge/contracts";
import { A } from "@mobily/ts-belt";
import { digitsOnly, hasKeywordBefore, matchesOf, type TDetector, type TPiiMatch } from "./pii-types";

const CARD_CANDIDATE = /(?<!\d)\d(?:[ -]?\d){12,18}(?!\d)/g;
const REPEATED_DIGIT = /^(\d)\1+$/;
const CARD_KEYWORDS: ReadonlyArray<RegExp> = [
	/kartu/,
	/\bcard\b/,
	/credit/,
	/kredit/,
	/debit/,
	/\bvisa\b/,
	/mastercard/,
	/\bjcb\b/,
	/\bamex\b/,
	/\bcc\b/,
];
const KNOWN_ISSUER_PREFIXES: ReadonlyArray<RegExp> = [
	/^4/,
	/^5[1-5]/,
	/^2(?:22[1-9]|2[3-9]\d|[3-6]\d{2}|7[01]\d|720)/,
	/^3[47]/,
	/^35(?:2[89]|[3-8]\d)/,
	/^6(?:011|5|4[4-9])/,
	/^62/,
];

const luhnDigit = (digit: number, index: number): number => {
	const doubled = index % 2 === 1 ? digit * 2 : digit;
	return doubled > 9 ? doubled - 9 : doubled;
};

export const passesLuhn = (digits: string): boolean =>
	digits.length > 0 &&
	A.reduceWithIndex(A.reverse([...digits]), 0, (sum, char, index) => sum + luhnDigit(Number(char), index)) %
		10 ===
		0;

export const hasKnownIssuerPrefix = (digits: string): boolean =>
	A.some(KNOWN_ISSUER_PREFIXES, (prefix) => prefix.test(digits));

export const detectCard: TDetector = (text: string): ReadonlyArray<TPiiMatch> =>
	mapPresent(matchesOf(text, CARD_CANDIDATE), (found): TPiiMatch | undefined => {
		const digits = digitsOnly(found[0]);
		if (!passesLuhn(digits) || REPEATED_DIGIT.test(digits)) {
			return undefined;
		}
		const keyword = hasKeywordBefore(text, found.index, CARD_KEYWORDS);
		if (!keyword && !hasKnownIssuerPrefix(digits)) {
			return undefined;
		}
		return {
			kind: PII_KIND.CARD,
			start: found.index,
			end: found.index + found[0].length,
			value: found[0],
			confidence: keyword ? PII_CONFIDENCE.HIGH : PII_CONFIDENCE.MEDIUM,
			reason: keyword ? PII_REASON.CARD_KEYWORD : PII_REASON.CARD_LUHN,
		};
	});
