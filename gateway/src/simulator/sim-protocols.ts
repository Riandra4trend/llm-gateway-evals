import { CHAT_ROLE, PROVIDER_KIND, RESPONSE_FORMAT, type TProviderKind } from "@lge/contracts";
import { A } from "@mobily/ts-belt";
import { match } from "ts-pattern";
import { z } from "zod";
import { ANTHROPIC_PATH } from "../providers/anthropic/anthropic-wire";
import { GEMINI_PATH } from "../providers/gemini/gemini-wire";
import { OLLAMA_PATH } from "../providers/ollama/ollama-adapter";
import { OPENAI_PATH } from "../providers/openai/openai-wire";
import type { TSimRequest, TSimTurn } from "./sim-types";

const DEFAULT_MAX_TOKENS = 1_024;
const GEMINI_MODEL_ROLE = "model";
const GEMINI_STREAM_MARKER = "streamGenerateContent";
const GEMINI_MODEL_PATTERN = /\/models\/([^:]+):/;

const turnSchema = z.object({ role: z.string(), content: z.string() });

const openAiSchema = z.object({
	model: z.string(),
	messages: z.array(turnSchema),
	max_completion_tokens: z.number().optional(),
	max_tokens: z.number().optional(),
	stream: z.boolean().optional(),
	response_format: z.object({ type: z.string() }).optional(),
});

const anthropicSchema = z.object({
	model: z.string(),
	system: z.string().optional(),
	messages: z.array(turnSchema),
	max_tokens: z.number(),
	stream: z.boolean().optional(),
});

const geminiSchema = z.object({
	contents: z.array(z.object({ role: z.string(), parts: z.array(z.object({ text: z.string() })) })),
	systemInstruction: z.object({ parts: z.array(z.object({ text: z.string() })) }).optional(),
	generationConfig: z.object({
		maxOutputTokens: z.number().optional(),
		responseMimeType: z.string().optional(),
	}),
});

const ollamaSchema = z.object({
	model: z.string(),
	messages: z.array(turnSchema),
	stream: z.boolean(),
	options: z.object({ num_predict: z.number().optional() }).optional(),
	format: z.string().optional(),
});

export const vendorOf = (url: URL): TProviderKind | null =>
	match(url.pathname)
		.when(
			(path) => path.endsWith(OPENAI_PATH.CHAT),
			() => PROVIDER_KIND.OPENAI,
		)
		.when(
			(path) => path.endsWith(ANTHROPIC_PATH.MESSAGES),
			() => PROVIDER_KIND.ANTHROPIC,
		)
		.when(
			(path) => path.endsWith(OLLAMA_PATH.CHAT),
			() => PROVIDER_KIND.OLLAMA,
		)
		.when(
			(path) => path.includes(GEMINI_PATH.MODELS),
			() => PROVIDER_KIND.GEMINI,
		)
		.otherwise(() => null);

const joinParts = (parts: ReadonlyArray<{ text: string }>): string =>
	A.join(
		A.map(parts, (part) => part.text),
		"",
	);

const geminiTurns = (body: z.infer<typeof geminiSchema>): ReadonlyArray<TSimTurn> => [
	...(body.systemInstruction === undefined
		? []
		: [{ role: CHAT_ROLE.SYSTEM, content: joinParts(body.systemInstruction.parts) }]),
	...A.map(body.contents, (content) => ({
		role: content.role === GEMINI_MODEL_ROLE ? CHAT_ROLE.ASSISTANT : CHAT_ROLE.USER,
		content: joinParts(content.parts),
	})),
];

export const parseSimRequest = (
	vendor: TProviderKind,
	url: URL,
	body: unknown,
	providerId: string,
): TSimRequest | null => {
	const base = { vendor, providerId };
	return match(vendor)
		.with(PROVIDER_KIND.OPENAI, PROVIDER_KIND.FAKE, () => {
			const parsed = openAiSchema.safeParse(body);
			return parsed.success
				? {
						...base,
						model: parsed.data.model,
						turns: parsed.data.messages,
						maxTokens: parsed.data.max_completion_tokens ?? parsed.data.max_tokens ?? DEFAULT_MAX_TOKENS,
						stream: parsed.data.stream ?? false,
						jsonMode: parsed.data.response_format?.type === RESPONSE_FORMAT.JSON_OBJECT,
					}
				: null;
		})
		.with(PROVIDER_KIND.ANTHROPIC, () => {
			const parsed = anthropicSchema.safeParse(body);
			return parsed.success
				? {
						...base,
						model: parsed.data.model,
						turns: [
							...(parsed.data.system === undefined
								? []
								: [{ role: CHAT_ROLE.SYSTEM, content: parsed.data.system }]),
							...parsed.data.messages,
						],
						maxTokens: parsed.data.max_tokens,
						stream: parsed.data.stream ?? false,
						jsonMode: false,
					}
				: null;
		})
		.with(PROVIDER_KIND.GEMINI, () => {
			const parsed = geminiSchema.safeParse(body);
			const model = GEMINI_MODEL_PATTERN.exec(url.pathname)?.[1];
			return parsed.success && model !== undefined
				? {
						...base,
						model: decodeURIComponent(model),
						turns: geminiTurns(parsed.data),
						maxTokens: parsed.data.generationConfig.maxOutputTokens ?? DEFAULT_MAX_TOKENS,
						stream: url.pathname.includes(GEMINI_STREAM_MARKER),
						jsonMode: parsed.data.generationConfig.responseMimeType !== undefined,
					}
				: null;
		})
		.with(PROVIDER_KIND.OLLAMA, () => {
			const parsed = ollamaSchema.safeParse(body);
			return parsed.success
				? {
						...base,
						model: parsed.data.model,
						turns: parsed.data.messages,
						maxTokens: parsed.data.options?.num_predict ?? DEFAULT_MAX_TOKENS,
						stream: parsed.data.stream,
						jsonMode: parsed.data.format !== undefined,
					}
				: null;
		})
		.exhaustive();
};
