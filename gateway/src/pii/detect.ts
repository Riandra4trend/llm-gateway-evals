import { PII_CONFIDENCE, PII_KIND, type TPiiConfidence, type TPiiKind } from "@lge/contracts";
import { A } from "@mobily/ts-belt";
import { detectCard } from "./card";
import { detectEmail, detectPhone } from "./contact";
import { detectNik } from "./nik";
import type { TDetector, TPiiMatch } from "./pii-types";
import { detectBankAccount, detectNpwp } from "./tax-and-bank";

const DETECTORS: ReadonlyArray<TDetector> = [
	detectNik,
	detectNpwp,
	detectPhone,
	detectEmail,
	detectCard,
	detectBankAccount,
];

const CONFIDENCE_RANK: Record<TPiiConfidence, number> = {
	[PII_CONFIDENCE.HIGH]: 2,
	[PII_CONFIDENCE.MEDIUM]: 1,
};

const KIND_RANK: Record<TPiiKind, number> = {
	[PII_KIND.BANK_ACCOUNT]: 6,
	[PII_KIND.CARD]: 5,
	[PII_KIND.NPWP]: 4,
	[PII_KIND.NIK]: 3,
	[PII_KIND.PHONE]: 2,
	[PII_KIND.EMAIL]: 1,
};

const overlaps = (left: TPiiMatch, right: TPiiMatch): boolean =>
	left.start < right.end && right.start < left.end;

const rankOf = (found: TPiiMatch): ReadonlyArray<number> => [
	CONFIDENCE_RANK[found.confidence],
	KIND_RANK[found.kind],
	found.end - found.start,
];

export const outranks = (candidate: TPiiMatch, incumbent: TPiiMatch): boolean => {
	const pairs = A.zip(rankOf(candidate), rankOf(incumbent));
	const decisive = A.find(pairs, ([left, right]) => left !== right);
	return decisive !== undefined && decisive !== null && decisive[0] > decisive[1];
};

export const resolveOverlaps = (found: ReadonlyArray<TPiiMatch>): ReadonlyArray<TPiiMatch> =>
	A.reduce(
		A.sort(found, (left, right) => left.start - right.start || right.end - left.end),
		[] as ReadonlyArray<TPiiMatch>,
		(kept, candidate) => {
			const last = A.last(kept);
			if (last === undefined || last === null || !overlaps(last, candidate)) {
				return A.append(kept, candidate);
			}
			return outranks(candidate, last) ? A.append(A.initOrEmpty(kept), candidate) : kept;
		},
	);

export const detectPii = (text: string): ReadonlyArray<TPiiMatch> =>
	resolveOverlaps(A.flat(A.map(DETECTORS, (detector) => detector(text))));
