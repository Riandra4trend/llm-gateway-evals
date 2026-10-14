import {
	CHAT_ROLE,
	MS_PER_SECOND,
	OPENAI_OBJECT,
	type TChatCompletionChunk,
	type TChatCompletionResponse,
	type TFinishReason,
	type TUsageWire,
} from "@lge/contracts";
import { ID_PREFIX } from "../platform/ids";
import type { TTokenUsage } from "../policy/pricing";

export type TCompletionMeta = {
	id: string;
	created: number;
	model: string;
};

export type TChunkDelta = {
	role?: typeof CHAT_ROLE.ASSISTANT;
	content?: string;
};

export const completionMeta = (requestId: string, now: number, model: string): TCompletionMeta => ({
	id: ID_PREFIX.COMPLETION + requestId.slice(ID_PREFIX.REQUEST.length),
	created: Math.floor(now / MS_PER_SECOND),
	model,
});

export const usageWire = (usage: TTokenUsage | null): TUsageWire => ({
	prompt_tokens: usage?.inputTokens ?? 0,
	completion_tokens: usage?.outputTokens ?? 0,
	total_tokens: (usage?.inputTokens ?? 0) + (usage?.outputTokens ?? 0),
});

export const completionBody = (
	meta: TCompletionMeta,
	text: string,
	finish: TFinishReason,
	usage: TTokenUsage | null,
): TChatCompletionResponse => ({
	id: meta.id,
	object: OPENAI_OBJECT.COMPLETION,
	created: meta.created,
	model: meta.model,
	choices: [{ index: 0, message: { role: CHAT_ROLE.ASSISTANT, content: text }, finish_reason: finish }],
	usage: usageWire(usage),
});

export const chunkBody = (
	meta: TCompletionMeta,
	delta: TChunkDelta | null,
	finish: TFinishReason | null,
	usage: TTokenUsage | null = null,
): TChatCompletionChunk => ({
	id: meta.id,
	object: OPENAI_OBJECT.CHUNK,
	created: meta.created,
	model: meta.model,
	choices: delta === null ? [] : [{ index: 0, delta, finish_reason: finish }],
	...(usage === null ? {} : { usage: usageWire(usage) }),
});
