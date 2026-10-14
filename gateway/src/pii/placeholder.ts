import { PII_KIND, type TPiiKind } from "@lge/contracts";
import { A, D } from "@mobily/ts-belt";

export const PLACEHOLDER_LABEL: Record<TPiiKind, string> = {
	[PII_KIND.NIK]: "NIK",
	[PII_KIND.NPWP]: "NPWP",
	[PII_KIND.PHONE]: "PHONE",
	[PII_KIND.EMAIL]: "EMAIL",
	[PII_KIND.CARD]: "CARD",
	[PII_KIND.BANK_ACCOUNT]: "BANK_ACCOUNT",
};

export const PLACEHOLDER_PATTERN = /\[(NIK|NPWP|PHONE|EMAIL|CARD|BANK_ACCOUNT)_(\d{1,4})\]/g;
export const PARTIAL_PLACEHOLDER = /^\[[A-Z_]*\d*$/;
export const MAX_PLACEHOLDER_LENGTH = 20;

const KIND_BY_LABEL: Readonly<Record<string, TPiiKind>> = D.fromPairs(
	A.map(D.toPairs(PLACEHOLDER_LABEL), ([kind, label]): readonly [string, TPiiKind] => [
		label,
		kind as TPiiKind,
	]),
);

export const placeholderFor = (kind: TPiiKind, index: number): string =>
	`[${PLACEHOLDER_LABEL[kind]}_${index}]`;

export const redactionFor = (kind: TPiiKind): string => `[${PLACEHOLDER_LABEL[kind]}]`;

export const highestPlaceholderIndex = (texts: ReadonlyArray<string>): Partial<Record<TPiiKind, number>> =>
	A.reduce(
		A.flat(A.map(texts, (text) => [...text.matchAll(PLACEHOLDER_PATTERN)])),
		{} as Partial<Record<TPiiKind, number>>,
		(highest, found) => {
			const kind = KIND_BY_LABEL[found[1] ?? ""];
			if (kind === undefined) {
				return highest;
			}
			return { ...highest, [kind]: Math.max(highest[kind] ?? 0, Number(found[2])) };
		},
	);
