import { CHAT_ROLE, FINISH_REASON, MEDIA_TYPE, mapPresent, type TFinishReason } from "@lge/contracts";
import { A } from "@mobily/ts-belt";
import { match } from "ts-pattern";
import { z } from "zod";
import { optionalField, optionalList } from "../adapter-options";
import type { TProviderCall, TProviderUsage } from "../provider-types";

export const GEMINI_PATH = {
	MODELS: "/models/",
	GENERATE: ":generateContent",
	STREAM: ":streamGenerateContent?alt=sse",
} as const;
export const GEMINI_HEADER = { API_KEY: "x-goog-api-key" } as const;

const GEMINI_ROLE = { USER: "user", MODEL: "model" } as const;
const GEMINI_FINISH = { MAX_TOKENS: "MAX_TOKENS", STOP: "STOP" } as const;
const TURN_SEPARATOR = "\n\n";

export const geminiResponseSchema = z.object({
	candidates: z
		.array(
			z.object({
				content: z
					.object({ parts: z.array(z.object({ text: z.string().optional() })).optional() })
					.optional(),
				finishReason: z.string().optional(),
			}),
		)
		.optional(),
	usageMetadata: z
		.object({
			promptTokenCount: z.number().optional(),
			candidatesTokenCount: z.number().optional(),
			thoughtsTokenCount: z.number().optional(),
		})
		.optional(),
});
export type TGeminiResponse = z.infer<typeof geminiResponseSchema>;

export const geminiFinish = (reason: string | undefined): TFinishReason =>
	match(reason)
		.with(undefined, GEMINI_FINISH.STOP, () => FINISH_REASON.STOP)
		.with(GEMINI_FINISH.MAX_TOKENS, () => FINISH_REASON.LENGTH)
		.otherwise(() => FINISH_REASON.CONTENT_FILTER);

export const geminiText = (response: TGeminiResponse): string =>
	A.join(
		mapPresent(A.head(response.candidates ?? [])?.content?.parts ?? [], (part) => part.text),
		"",
	);

export const geminiUsage = (response: TGeminiResponse): TProviderUsage | null => {
	const usage = response.usageMetadata;
	return usage === undefined
		? null
		: {
				inputTokens: usage.promptTokenCount ?? 0,
				outputTokens: (usage.candidatesTokenCount ?? 0) + (usage.thoughtsTokenCount ?? 0),
			};
};

export const geminiBody = (call: TProviderCall): Record<string, unknown> => {
	const system = A.filter(call.messages, (message) => message.role === CHAT_ROLE.SYSTEM);
	const turns = A.reject(call.messages, (message) => message.role === CHAT_ROLE.SYSTEM);
	return {
		contents: A.map(turns, (message) => ({
			role: message.role === CHAT_ROLE.ASSISTANT ? GEMINI_ROLE.MODEL : GEMINI_ROLE.USER,
			parts: [{ text: message.content }],
		})),
		...(A.isEmpty(system)
			? {}
			: {
					systemInstruction: {
						parts: [
							{
								text: A.join(
									A.map(system, (message) => message.content),
									TURN_SEPARATOR,
								),
							},
						],
					},
				}),
		generationConfig: {
			maxOutputTokens: call.maxTokens,
			...optionalField("temperature", call.temperature),
			...optionalField("topP", call.topP),
			...optionalField("seed", call.seed),
			...optionalList("stopSequences", call.stop),
			...(call.jsonMode ? { responseMimeType: MEDIA_TYPE.JSON } : {}),
		},
	};
};
