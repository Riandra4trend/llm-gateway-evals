import { mapPresent, PII_CONFIDENCE, PII_KIND, PII_REASON } from "@lge/contracts";
import { A } from "@mobily/ts-belt";
import { hasKeywordBefore, matchesOf, type TDetector, type TPiiMatch } from "./pii-types";

const NPWP_FORMATTED = /(?<!\d)\d{2}\.\d{3}\.\d{3}\.\d-\d{3}\.\d{3}(?!\d)/g;
const NPWP_DIGITS = /(?<!\d)0?\d{15}(?!\d)/g;
const NPWP_KEYWORDS: ReadonlyArray<RegExp> = [/\bnpwp\b/, /wajib pajak/, /\btax id\b/];
const BANK_ACCOUNT_PATTERN =
	/(?:rekening|no\.?\s?rek\b\.?|norek|account(?:\s+(?:no\.?|number))?|acc\.?\s?no\.?|virtual\s+account|\bva\b)[^\d\n]{0,24}(\d(?:[ .-]?\d){7,17})(?!\d)/dgi;

const npwpMatch = (found: RegExpExecArray, reason: TPiiMatch["reason"]): TPiiMatch => ({
	kind: PII_KIND.NPWP,
	start: found.index,
	end: found.index + found[0].length,
	value: found[0],
	confidence: PII_CONFIDENCE.HIGH,
	reason,
});

export const detectNpwp: TDetector = (text: string): ReadonlyArray<TPiiMatch> =>
	A.concat(
		A.map(matchesOf(text, NPWP_FORMATTED), (found): TPiiMatch => npwpMatch(found, PII_REASON.NPWP_FORMAT)),
		mapPresent(matchesOf(text, NPWP_DIGITS), (found): TPiiMatch | undefined =>
			hasKeywordBefore(text, found.index, NPWP_KEYWORDS)
				? npwpMatch(found, PII_REASON.NPWP_KEYWORD)
				: undefined,
		),
	);

export const detectBankAccount: TDetector = (text: string): ReadonlyArray<TPiiMatch> =>
	mapPresent(matchesOf(text, BANK_ACCOUNT_PATTERN), (found): TPiiMatch | undefined => {
		const span = found.indices?.[1];
		const value = found[1];
		if (span === undefined || value === undefined) {
			return undefined;
		}
		return {
			kind: PII_KIND.BANK_ACCOUNT,
			start: span[0],
			end: span[1],
			value,
			confidence: PII_CONFIDENCE.HIGH,
			reason: PII_REASON.BANK_KEYWORD,
		};
	});
