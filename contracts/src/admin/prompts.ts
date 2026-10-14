import { z } from "zod";
import { CHAT_ROLE } from "../keys/provider";

export const PROMPT_NAME_PATTERN = /^[a-z0-9][a-z0-9-]{1,63}$/;
export const PROMPT_LABEL_PATTERN = /^[a-z][a-z0-9-]{1,31}$/;

export const promptMessageSchema = z.object({
	role: z.enum(CHAT_ROLE),
	content: z.string().min(1),
});
export type TPromptMessage = z.infer<typeof promptMessageSchema>;

export const promptVersionSchema = z.object({
	name: z.string(),
	version: z.int(),
	messages: z.array(promptMessageSchema).readonly(),
	variables: z.array(z.string()).readonly(),
	note: z.string(),
	createdAt: z.int(),
});
export type TPromptVersion = z.infer<typeof promptVersionSchema>;

export const promptSchema = z.object({
	name: z.string(),
	description: z.string(),
	labels: z.record(z.string(), z.int()),
	versions: z.array(promptVersionSchema).readonly(),
});
export type TPrompt = z.infer<typeof promptSchema>;

export const promptListSchema = z.object({ items: z.array(promptSchema).readonly() });
export type TPromptList = z.infer<typeof promptListSchema>;

export const promptVersionInputSchema = z.object({
	description: z.string().max(280).optional(),
	messages: z.array(promptMessageSchema).min(1).max(32).readonly(),
	note: z.string().max(280).default(""),
});
export type TPromptVersionInput = z.infer<typeof promptVersionInputSchema>;

export const promptLabelInputSchema = z.object({
	label: z.string().regex(PROMPT_LABEL_PATTERN),
	version: z.int().positive(),
});
export type TPromptLabelInput = z.infer<typeof promptLabelInputSchema>;
