import { mapPresent, PII_CONFIDENCE, PII_KIND, PII_REASON } from "@lge/contracts";
import { match } from "ts-pattern";
import { digitsOnly, hasKeywordBefore, matchesOf, type TDetector, type TPiiMatch } from "./pii-types";
import { FEMALE_DAY_OFFSET, PROVINCE_CODES, REGENCY_CODE_MAX } from "./province-codes";

const NIK_LENGTH = 16;
const ZERO_SERIAL = "0000";
const NIK_PATTERN = /(?<!\d)(?:\d{4}([ .-]?)\d{4}\1\d{4}\1\d{4}|\d{6}([ .-])\d{6}\2\d{4})(?!\d)/g;
const NIK_KEYWORDS: ReadonlyArray<RegExp> = [
	/\bnik\b/,
	/\bktp\b/,
	/kependudukan/,
	/\bkk\b/,
	/kartu keluarga/,
];

const daysInMonth = (month: number, yearTwoDigits: number): number =>
	match(month)
		.with(2, () => (yearTwoDigits % 4 === 0 ? 29 : 28))
		.with(4, 6, 9, 11, () => 30)
		.otherwise(() => 31);

const inRange = (value: number, low: number, high: number): boolean => value >= low && value <= high;

export const isValidNikStructure = (digits: string): boolean => {
	if (digits.length !== NIK_LENGTH) {
		return false;
	}
	const regency = Number(digits.slice(2, 4));
	const district = Number(digits.slice(4, 6));
	const rawDay = Number(digits.slice(6, 8));
	const month = Number(digits.slice(8, 10));
	const year = Number(digits.slice(10, 12));
	const day = rawDay > FEMALE_DAY_OFFSET ? rawDay - FEMALE_DAY_OFFSET : rawDay;
	return (
		PROVINCE_CODES.has(digits.slice(0, 2)) &&
		inRange(regency, 1, REGENCY_CODE_MAX) &&
		district >= 1 &&
		inRange(month, 1, 12) &&
		inRange(day, 1, daysInMonth(month, year)) &&
		digits.slice(12) !== ZERO_SERIAL
	);
};

export const detectNik: TDetector = (text: string): ReadonlyArray<TPiiMatch> =>
	mapPresent(matchesOf(text, NIK_PATTERN), (found): TPiiMatch | undefined => {
		if (!isValidNikStructure(digitsOnly(found[0]))) {
			return undefined;
		}
		const keyword = hasKeywordBefore(text, found.index, NIK_KEYWORDS);
		return {
			kind: PII_KIND.NIK,
			start: found.index,
			end: found.index + found[0].length,
			value: found[0],
			confidence: keyword ? PII_CONFIDENCE.HIGH : PII_CONFIDENCE.MEDIUM,
			reason: keyword ? PII_REASON.NIK_KEYWORD : PII_REASON.NIK_STRUCTURE,
		};
	});
