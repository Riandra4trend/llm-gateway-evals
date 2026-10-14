import { z } from "zod";
import { CHAT_ROLE, FINISH_REASON, OPENAI_OBJECT } from "../keys/provider";

export const usageSchema = z.object({
	prompt_tokens: z.int().nonnegative(),
	completion_tokens: z.int().nonnegative(),
	total_tokens: z.int().nonnegative(),
});
export type TUsageWire = z.infer<typeof usageSchema>;

export const chatCompletionResponseSchema = z.object({
	id: z.string(),
	object: z.literal(OPENAI_OBJECT.COMPLETION),
	created: z.int(),
	model: z.string(),
	choices: z.array(
		z.object({
			index: z.int(),
			message: z.object({
				role: z.literal(CHAT_ROLE.ASSISTANT),
				content: z.string(),
			}),
			finish_reason: z.enum(FINISH_REASON),
		}),
	),
	usage: usageSchema,
});
export type TChatCompletionResponse = z.infer<typeof chatCompletionResponseSchema>;

export const chatCompletionChunkSchema = z.object({
	id: z.string(),
	object: z.literal(OPENAI_OBJECT.CHUNK),
	created: z.int(),
	model: z.string(),
	choices: z.array(
		z.object({
			index: z.int(),
			delta: z.object({
				role: z.literal(CHAT_ROLE.ASSISTANT).optional(),
				content: z.string().optional(),
			}),
			finish_reason: z.enum(FINISH_REASON).nullable(),
		}),
	),
	usage: usageSchema.nullable().optional(),
});
export type TChatCompletionChunk = z.infer<typeof chatCompletionChunkSchema>;

export const errorEnvelopeSchema = z.object({
	error: z.object({
		code: z.string(),
		message: z.string(),
		details: z.unknown(),
		request_id: z.string(),
	}),
});
export type TErrorEnvelope = z.infer<typeof errorEnvelopeSchema>;

export const STREAM_DONE = "[DONE]";
