import { HEADER, MEDIA_TYPE } from "@lge/contracts";
import { A } from "@mobily/ts-belt";
import { match } from "ts-pattern";
import type { TClock } from "../platform/clock";

export type TTimedFrame = {
	delayMs: number;
	text: string;
};

const encoder = new TextEncoder();

export const jsonResponse = (
	status: number,
	body: unknown,
	headers: Readonly<Record<string, string>> = {},
): Response =>
	new Response(JSON.stringify(body), {
		status,
		headers: { [HEADER.CONTENT_TYPE]: MEDIA_TYPE.JSON, ...headers },
	});

export const piecesOf = (text: string, wordsPerPiece: number): ReadonlyArray<string> => {
	const words = text.match(/\S+\s*/g) ?? [];
	const pieces = A.makeWithIndex(Math.ceil(words.length / wordsPerPiece), (index) =>
		A.join(A.slice(words, index * wordsPerPiece, wordsPerPiece), ""),
	);
	return A.isEmpty(pieces) ? [text] : pieces;
};

const STALL_MS = 3_600_000;

export const timedFrames = (
	frames: ReadonlyArray<string>,
	firstDelayMs: number,
	restDelayMs: number,
	stallAfter: number | null = null,
): ReadonlyArray<TTimedFrame> =>
	A.mapWithIndex(frames, (index, text) => ({
		delayMs: match({ stalled: stallAfter !== null && index >= stallAfter, first: index === 0 })
			.with({ stalled: true }, () => STALL_MS)
			.with({ first: true }, () => firstDelayMs)
			.otherwise(() => restDelayMs),
		text,
	}));

export const streamResponse = (
	frames: ReadonlyArray<TTimedFrame>,
	contentType: string,
	clock: TClock,
	signal: AbortSignal | undefined,
): Response => {
	let index = 0;
	const body = new ReadableStream<Uint8Array>({
		pull: async (controller): Promise<void> => {
			const frame = frames[index];
			if (frame === undefined) {
				controller.close();
				return;
			}
			index += 1;
			try {
				await clock.sleep(frame.delayMs, signal);
				controller.enqueue(encoder.encode(frame.text));
			} catch (error) {
				controller.error(error);
			}
		},
	});
	return new Response(body, { status: 200, headers: { [HEADER.CONTENT_TYPE]: contentType } });
};
