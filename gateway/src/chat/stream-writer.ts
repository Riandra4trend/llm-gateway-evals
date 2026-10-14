import { CHAT_ROLE, ERROR_CODE, STREAM_DONE, type TFinishReason } from "@lge/contracts";
import { G } from "@mobily/ts-belt";
import type { SSEStreamingApi } from "hono/streaming";
import { errorBody } from "../platform/errors";
import type { TTokenUsage } from "../policy/pricing";
import { chunkBody, type TCompletionMeta } from "./chunks";

export type TStreamWriter = {
	role: () => Promise<void>;
	delta: (text: string) => Promise<void>;
	finish: (reason: TFinishReason) => Promise<void>;
	usage: (usage: TTokenUsage | null) => Promise<void>;
	interrupted: (requestId: string, details: unknown) => Promise<void>;
	done: () => Promise<void>;
};

export const createStreamWriter = (sse: SSEStreamingApi, meta: TCompletionMeta): TStreamWriter => {
	const send = async (payload: unknown): Promise<void> => {
		if (sse.aborted || sse.closed) {
			return;
		}
		await sse
			.writeSSE({ data: G.isString(payload) ? payload : JSON.stringify(payload) })
			.catch((): undefined => undefined);
	};
	return {
		role: (): Promise<void> => send(chunkBody(meta, { role: CHAT_ROLE.ASSISTANT, content: "" }, null)),
		delta: async (text: string): Promise<void> => {
			if (text !== "") {
				await send(chunkBody(meta, { content: text }, null));
			}
		},
		finish: (reason: TFinishReason): Promise<void> => send(chunkBody(meta, {}, reason)),
		usage: (usage: TTokenUsage | null): Promise<void> => send(chunkBody(meta, null, null, usage)),
		interrupted: (requestId: string, details: unknown): Promise<void> =>
			send(errorBody(ERROR_CODE.STREAM_INTERRUPTED, requestId, details)),
		done: (): Promise<void> => send(STREAM_DONE),
	};
};
