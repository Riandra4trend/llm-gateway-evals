import { CHAT_ROLE, OPENAI_OBJECT, PROVIDER_KIND } from "@lge/contracts";
import { A } from "@mobily/ts-belt";
import { match } from "ts-pattern";
import { ANTHROPIC_EVENT } from "../providers/anthropic/anthropic-wire";
import type { TSimReply, TSimRequest } from "./sim-types";
import { SIM_WIRE as W } from "./sim-wire";

export type TSimMeta = {
	id: string;
	created: number;
};

const sse = (data: unknown): string => W.DATA_PREFIX + JSON.stringify(data) + W.SSE_LINE_END;
const namedSse = (event: string, data: unknown): string => `${W.EVENT_PREFIX}${event}\n${sse(data)}`;

const openAiUsage = (reply: TSimReply): Record<string, number> => ({
	prompt_tokens: reply.inputTokens,
	completion_tokens: reply.outputTokens,
	total_tokens: reply.inputTokens + reply.outputTokens,
});

export const simJsonBody = (request: TSimRequest, reply: TSimReply, meta: TSimMeta): unknown =>
	match(request.vendor)
		.with(PROVIDER_KIND.OPENAI, PROVIDER_KIND.FAKE, () => ({
			id: meta.id,
			object: OPENAI_OBJECT.COMPLETION,
			created: Math.floor(meta.created / 1000),
			model: request.model,
			choices: [
				{
					index: 0,
					message: { role: CHAT_ROLE.ASSISTANT, content: reply.text },
					finish_reason: reply.truncated ? W.OPENAI_LENGTH : W.OPENAI_STOP,
				},
			],
			usage: openAiUsage(reply),
		}))
		.with(PROVIDER_KIND.ANTHROPIC, () => ({
			id: meta.id,
			type: W.ANTHROPIC_MESSAGE,
			role: CHAT_ROLE.ASSISTANT,
			model: request.model,
			content: [{ type: W.ANTHROPIC_TEXT, text: reply.text }],
			stop_reason: reply.truncated ? W.ANTHROPIC_MAX_TOKENS : W.ANTHROPIC_END_TURN,
			usage: { input_tokens: reply.inputTokens, output_tokens: reply.outputTokens },
		}))
		.with(PROVIDER_KIND.GEMINI, () => ({
			candidates: [
				{
					content: { role: W.GEMINI_MODEL, parts: [{ text: reply.text }] },
					finishReason: reply.truncated ? W.GEMINI_MAX_TOKENS : W.GEMINI_STOP,
				},
			],
			usageMetadata: {
				promptTokenCount: reply.inputTokens,
				candidatesTokenCount: reply.outputTokens,
				totalTokenCount: reply.inputTokens + reply.outputTokens,
			},
			modelVersion: request.model,
		}))
		.with(PROVIDER_KIND.OLLAMA, () => ({
			model: request.model,
			created_at: new Date(meta.created).toISOString(),
			message: { role: CHAT_ROLE.ASSISTANT, content: reply.text },
			done: true,
			done_reason: reply.truncated ? W.OLLAMA_LENGTH : W.OLLAMA_STOP,
			prompt_eval_count: reply.inputTokens,
			eval_count: reply.outputTokens,
		}))
		.exhaustive();

const openAiFrames = (
	request: TSimRequest,
	reply: TSimReply,
	pieces: ReadonlyArray<string>,
	meta: TSimMeta,
): ReadonlyArray<string> => {
	const chunk = (choices: ReadonlyArray<unknown>, extra: Record<string, unknown> = {}): string =>
		sse({
			id: meta.id,
			object: OPENAI_OBJECT.CHUNK,
			created: Math.floor(meta.created / 1000),
			model: request.model,
			choices,
			...extra,
		});
	return [
		...A.map(pieces, (piece) =>
			chunk([{ index: 0, delta: { role: CHAT_ROLE.ASSISTANT, content: piece }, finish_reason: null }]),
		),
		chunk([{ index: 0, delta: {}, finish_reason: reply.truncated ? W.OPENAI_LENGTH : W.OPENAI_STOP }]),
		chunk([], { usage: openAiUsage(reply) }) + W.DATA_PREFIX + W.DONE + W.SSE_LINE_END,
	];
};

const anthropicFrames = (
	request: TSimRequest,
	reply: TSimReply,
	pieces: ReadonlyArray<string>,
	meta: TSimMeta,
): ReadonlyArray<string> => [
	namedSse(ANTHROPIC_EVENT.MESSAGE_START, {
		type: ANTHROPIC_EVENT.MESSAGE_START,
		message: {
			id: meta.id,
			type: W.ANTHROPIC_MESSAGE,
			role: CHAT_ROLE.ASSISTANT,
			model: request.model,
			content: [],
			usage: { input_tokens: reply.inputTokens, output_tokens: 1 },
		},
	}) +
		namedSse(W.ANTHROPIC_BLOCK_START, {
			type: W.ANTHROPIC_BLOCK_START,
			index: 0,
			content_block: { type: W.ANTHROPIC_TEXT, text: "" },
		}),
	...A.map(pieces, (piece) =>
		namedSse(ANTHROPIC_EVENT.CONTENT_DELTA, {
			type: ANTHROPIC_EVENT.CONTENT_DELTA,
			index: 0,
			delta: { type: W.ANTHROPIC_TEXT_DELTA, text: piece },
		}),
	),
	namedSse(W.ANTHROPIC_BLOCK_STOP, { type: W.ANTHROPIC_BLOCK_STOP, index: 0 }) +
		namedSse(ANTHROPIC_EVENT.MESSAGE_DELTA, {
			type: ANTHROPIC_EVENT.MESSAGE_DELTA,
			delta: {
				stop_reason: reply.truncated ? W.ANTHROPIC_MAX_TOKENS : W.ANTHROPIC_END_TURN,
				stop_sequence: null,
			},
			usage: { output_tokens: reply.outputTokens },
		}) +
		namedSse(ANTHROPIC_EVENT.MESSAGE_STOP, { type: ANTHROPIC_EVENT.MESSAGE_STOP }),
];

const geminiFrames = (
	request: TSimRequest,
	reply: TSimReply,
	pieces: ReadonlyArray<string>,
): ReadonlyArray<string> =>
	A.mapWithIndex(pieces, (index, piece) => {
		const last = index === pieces.length - 1;
		const body = {
			candidates: [
				{
					content: { role: W.GEMINI_MODEL, parts: [{ text: piece }] },
					...(last ? { finishReason: reply.truncated ? W.GEMINI_MAX_TOKENS : W.GEMINI_STOP } : {}),
				},
			],
			...(last
				? { usageMetadata: { promptTokenCount: reply.inputTokens, candidatesTokenCount: reply.outputTokens } }
				: {}),
			modelVersion: request.model,
		};
		return W.DATA_PREFIX + JSON.stringify(body) + W.GEMINI_LINE_END;
	});

const ollamaFrames = (
	request: TSimRequest,
	reply: TSimReply,
	pieces: ReadonlyArray<string>,
	meta: TSimMeta,
): ReadonlyArray<string> => {
	const line = (body: Record<string, unknown>): string =>
		JSON.stringify({ model: request.model, created_at: new Date(meta.created).toISOString(), ...body }) +
		W.NDJSON_LINE_END;
	return [
		...A.map(pieces, (piece) =>
			line({ message: { role: CHAT_ROLE.ASSISTANT, content: piece }, done: false }),
		),
		line({
			message: { role: CHAT_ROLE.ASSISTANT, content: "" },
			done: true,
			done_reason: reply.truncated ? W.OLLAMA_LENGTH : W.OLLAMA_STOP,
			prompt_eval_count: reply.inputTokens,
			eval_count: reply.outputTokens,
		}),
	];
};

export const simStreamFrames = (
	request: TSimRequest,
	reply: TSimReply,
	pieces: ReadonlyArray<string>,
	meta: TSimMeta,
): ReadonlyArray<string> =>
	match(request.vendor)
		.with(PROVIDER_KIND.OPENAI, PROVIDER_KIND.FAKE, () => openAiFrames(request, reply, pieces, meta))
		.with(PROVIDER_KIND.ANTHROPIC, () => anthropicFrames(request, reply, pieces, meta))
		.with(PROVIDER_KIND.GEMINI, () => geminiFrames(request, reply, pieces))
		.with(PROVIDER_KIND.OLLAMA, () => ollamaFrames(request, reply, pieces, meta))
		.exhaustive();
