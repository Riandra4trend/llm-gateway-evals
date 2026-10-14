import { FINISH_REASON, RESPONSE_FORMAT, type TFinishReason } from "@lge/contracts";
import { match } from "ts-pattern";
import { z } from "zod";
import { optionalField, optionalList } from "../adapter-options";
import type { TProviderCall, TProviderUsage } from "../provider-types";

export const OPENAI_PATH = { CHAT: "/chat/completions" } as const;
export const OPENAI_DONE = "[DONE]";

const OPENAI_FINISH = { LENGTH: "length", CONTENT_FILTER: "content_filter" } as const;

const usageSchema = z.object({
	prompt_tokens: z.number(),
	completion_tokens: z.number(),
});

export const openAiResponseSchema = z.object({
	choices: z
		.array(
			z.object({
				message: z.object({ content: z.string().nullable() }),
				finish_reason: z.string().nullable(),
			}),
		)
		.min(1),
	usage: usageSchema.nullable().optional(),
});

export const openAiChunkSchema = z.object({
	choices: z
		.array(
			z.object({
				delta: z.object({ content: z.string().nullable().optional() }).optional(),
				finish_reason: z.string().nullable().optional(),
			}),
		)
		.optional(),
	usage: usageSchema.nullable().optional(),
	error: z.object({ message: z.string().optional() }).optional(),
});

export type TOpenAiChunk = z.infer<typeof openAiChunkSchema>;

export const openAiFinish = (reason: string | null | undefined): TFinishReason =>
	match(reason)
		.with(OPENAI_FINISH.LENGTH, () => FINISH_REASON.LENGTH)
		.with(OPENAI_FINISH.CONTENT_FILTER, () => FINISH_REASON.CONTENT_FILTER)
		.otherwise(() => FINISH_REASON.STOP);

export const openAiUsage = (usage: z.infer<typeof usageSchema> | null | undefined): TProviderUsage | null =>
	usage === null || usage === undefined
		? null
		: { inputTokens: usage.prompt_tokens, outputTokens: usage.completion_tokens };

export const openAiBody = (call: TProviderCall, stream: boolean): Record<string, unknown> => ({
	model: call.model,
	messages: call.messages,
	max_completion_tokens: call.maxTokens,
	...optionalField("temperature", call.temperature),
	...optionalField("top_p", call.topP),
	...optionalField("seed", call.seed),
	...optionalList("stop", call.stop),
	...(call.jsonMode ? { response_format: { type: RESPONSE_FORMAT.JSON_OBJECT } } : {}),
	...(stream ? { stream: true, stream_options: { include_usage: true } } : {}),
});
