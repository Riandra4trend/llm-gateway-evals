import { PII_CONFIDENCE, PII_KIND, PII_REASON } from "@lge/contracts";
import { A } from "@mobily/ts-belt";
import { match } from "ts-pattern";
import { digitsOnly, matchesOf, type TDetector, type TPiiMatch } from "./pii-types";

const MOBILE_PATTERN = /(?<![\w+])(?:\+62[ .-]?|62|0)8(?:[ .-]?\d){8,11}(?!\d)/g;
const LANDLINE_PATTERN = /(?<![\w+])\+62[ .-]?[2-79](?:[ .-]?\d){7,10}(?!\d)/g;
const EMAIL_PATTERN = /(?<![\w.%+-])[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/g;
const INDONESIA_CODE = "62";
const TRUNK_PREFIX = "0";

export const canonicalPhone = (value: string): string => {
	const national = match(digitsOnly(value))
		.when(
			(digits) => digits.startsWith(INDONESIA_CODE),
			(digits) => digits.slice(INDONESIA_CODE.length),
		)
		.when(
			(digits) => digits.startsWith(TRUNK_PREFIX),
			(digits) => digits.slice(TRUNK_PREFIX.length),
		)
		.otherwise((digits) => digits);
	return `+${INDONESIA_CODE}${national}`;
};

const toMatch = (
	found: RegExpExecArray,
	kind: TPiiMatch["kind"],
	reason: TPiiMatch["reason"],
): TPiiMatch => ({
	kind,
	start: found.index,
	end: found.index + found[0].length,
	value: found[0],
	confidence: PII_CONFIDENCE.HIGH,
	reason,
});

export const detectPhone: TDetector = (text: string): ReadonlyArray<TPiiMatch> =>
	A.map(
		A.concat(matchesOf(text, MOBILE_PATTERN), matchesOf(text, LANDLINE_PATTERN)),
		(found): TPiiMatch => toMatch(found, PII_KIND.PHONE, PII_REASON.PHONE_FORMAT),
	);

export const detectEmail: TDetector = (text: string): ReadonlyArray<TPiiMatch> =>
	A.map(
		matchesOf(text, EMAIL_PATTERN),
		(found): TPiiMatch => toMatch(found, PII_KIND.EMAIL, PII_REASON.EMAIL_FORMAT),
	);
