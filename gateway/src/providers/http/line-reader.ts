import { A } from "@mobily/ts-belt";

const LINE_BREAK = /\r\n|\r|\n/;
const CARRIAGE_RETURN = "\r";

export type TSplitLines = {
	lines: ReadonlyArray<string>;
	rest: string;
};

export const splitLines = (text: string): TSplitLines => {
	const holdCarriageReturn = text.endsWith(CARRIAGE_RETURN);
	const parts = (holdCarriageReturn ? text.slice(0, -1) : text).split(LINE_BREAK);
	const last = A.last(parts) ?? "";
	return {
		lines: A.initOrEmpty(parts),
		rest: holdCarriageReturn ? last + CARRIAGE_RETURN : last,
	};
};

export const readLines = async function* (body: ReadableStream<Uint8Array>): AsyncGenerator<string> {
	const decoder = new TextDecoder();
	let pending = "";
	for await (const chunk of body) {
		const split = splitLines(pending + decoder.decode(chunk, { stream: true }));
		pending = split.rest;
		yield* split.lines;
	}
	const tail = splitLines(pending + decoder.decode());
	yield* tail.lines;
	const finalLine = tail.rest.replace(CARRIAGE_RETURN, "");
	if (finalLine !== "") {
		yield finalLine;
	}
};
