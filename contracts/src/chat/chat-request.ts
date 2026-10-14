import { z } from "zod";
import { CHAT_ROLE, CONTENT_PART, RESPONSE_FORMAT } from "../keys/provider";

export const CHAT_LIMITS = {
	MAX_MESSAGES: 256,
	MAX_TOKENS: 65_536,
	MAX_STOP_SEQUENCES: 4,
	MAX_MODEL_LENGTH: 128,
} as const;

export const CHAT_VALIDATION = {
	MESSAGES_OR_PROMPT: "messages_or_prompt_required",
} as const;

export const UNSUPPORTED_CHAT_FIELDS = [
	"tools",
	"tool_choice",
	"functions",
	"function_call",
	"audio",
	"modalities",
] as const;

const textPartSchema = z.object({
	type: z.literal(CONTENT_PART.TEXT),
	text: z.string(),
});

export const chatMessageSchema = z.object({
	role: z.enum(CHAT_ROLE),
	content: z.union([z.string(), z.array(textPartSchema).min(1)]),
	name: z.string().max(64).optional(),
});
export type TChatMessageInput = z.infer<typeof chatMessageSchema>;

export const promptReferenceSchema = z.object({
	name: z.string().min(1).max(128),
	label: z.string().min(1).max(64).optional(),
	version: z.int().positive().optional(),
	variables: z.record(z.string(), z.string()).default({}),
});
export type TPromptReference = z.infer<typeof promptReferenceSchema>;

export const chatCompletionRequestSchema = z
	.object({
		model: z.string().min(1).max(CHAT_LIMITS.MAX_MODEL_LENGTH),
		messages: z.array(chatMessageSchema).max(CHAT_LIMITS.MAX_MESSAGES).default([]),
		prompt: promptReferenceSchema.optional(),
		stream: z.boolean().default(false),
		stream_options: z.object({ include_usage: z.boolean().default(false) }).optional(),
		max_tokens: z.int().positive().max(CHAT_LIMITS.MAX_TOKENS).optional(),
		max_completion_tokens: z.int().positive().max(CHAT_LIMITS.MAX_TOKENS).optional(),
		temperature: z.number().min(0).max(2).optional(),
		top_p: z.number().gt(0).max(1).optional(),
		stop: z
			.union([z.string().min(1), z.array(z.string().min(1)).max(CHAT_LIMITS.MAX_STOP_SEQUENCES)])
			.optional(),
		seed: z.int().optional(),
		user: z.string().max(256).optional(),
		n: z.literal(1).optional(),
		response_format: z.object({ type: z.enum(RESPONSE_FORMAT) }).optional(),
	})
	.refine((request): boolean => request.messages.length > 0 || request.prompt !== undefined, {
		path: ["messages"],
		message: CHAT_VALIDATION.MESSAGES_OR_PROMPT,
	});
export type TChatCompletionRequest = z.infer<typeof chatCompletionRequestSchema>;
export type TChatCompletionRequestInput = z.input<typeof chatCompletionRequestSchema>;
