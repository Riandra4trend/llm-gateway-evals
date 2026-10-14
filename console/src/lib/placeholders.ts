import { A } from "@mobily/ts-belt";

export const SEGMENT = {
	TEXT: "text",
	MASK: "mask",
} as const;

export type TSegment = {
	kind: (typeof SEGMENT)[keyof typeof SEGMENT];
	text: string;
};

const PLACEHOLDER = /\[(?:NIK|NPWP|PHONE|EMAIL|CARD|BANK_ACCOUNT)(?:_\d{1,4})?\]/g;

export const segmentPlaceholders = (text: string): ReadonlyArray<TSegment> => {
	const matches = [...text.matchAll(PLACEHOLDER)];
	const folded = A.reduce(
		matches,
		{ cursor: 0, segments: [] as ReadonlyArray<TSegment> },
		(state, found) => ({
			cursor: found.index + found[0].length,
			segments: [
				...state.segments,
				...(found.index > state.cursor
					? [{ kind: SEGMENT.TEXT, text: text.slice(state.cursor, found.index) }]
					: []),
				{ kind: SEGMENT.MASK, text: found[0] },
			],
		}),
	);
	return folded.cursor < text.length
		? [...folded.segments, { kind: SEGMENT.TEXT, text: text.slice(folded.cursor) }]
		: folded.segments;
};

export const countPlaceholders = (text: string): number => A.length([...text.matchAll(PLACEHOLDER)]);
