import { FINISH_REASON, PROVIDER_KIND, type TFinishReason } from "@lge/contracts";
import { match } from "ts-pattern";
import { z } from "zod";
import { optionalField, optionalList, type TAdapterOptions, trimTrailingSlash } from "../adapter-options";
import { parseNdjson } from "../http/ndjson";
import { guardStream, postJson, readJson, responseBody } from "../http/post";
import {
	deltaEvent,
	finishEvent,
	type TProviderAdapter,
	type TProviderCall,
	type TProviderEvent,
	type TProviderResult,
	type TProviderUsage,
	usageEvent,
} from "../provider-types";

export const OLLAMA_PATH = { CHAT: "/api/chat" } as const;
const OLLAMA_DONE_REASON = { LENGTH: "length" } as const;
const OLLAMA_JSON_FORMAT = "json";

const ollamaMessageSchema = z.object({
	message: z.object({ content: z.string() }).optional(),
	done: z.boolean(),
	done_reason: z.string().optional(),
	prompt_eval_count: z.number().optional(),
	eval_count: z.number().optional(),
});
type TOllamaMessage = z.infer<typeof ollamaMessageSchema>;

const ollamaFinish = (reason: string | undefined): TFinishReason =>
	match(reason)
		.with(OLLAMA_DONE_REASON.LENGTH, () => FINISH_REASON.LENGTH)
		.otherwise(() => FINISH_REASON.STOP);

const ollamaUsage = (message: TOllamaMessage): TProviderUsage => ({
	inputTokens: message.prompt_eval_count ?? 0,
	outputTokens: message.eval_count ?? 0,
});

const ollamaBody = (call: TProviderCall, stream: boolean): Record<string, unknown> => ({
	model: call.model,
	messages: call.messages,
	stream,
	options: {
		num_predict: call.maxTokens,
		...optionalField("temperature", call.temperature),
		...optionalField("top_p", call.topP),
		...optionalField("seed", call.seed),
		...optionalList("stop", call.stop),
	},
	...(call.jsonMode ? { format: OLLAMA_JSON_FORMAT } : {}),
});

export const createOllamaAdapter = (options: TAdapterOptions): TProviderAdapter => {
	const url = `${trimTrailingSlash(options.baseUrl)}${OLLAMA_PATH.CHAT}`;

	const post = (call: TProviderCall, stream: boolean): Promise<Response> =>
		postJson({
			fetch: options.fetch,
			url,
			headers: {},
			body: ollamaBody(call, stream),
			signal: call.signal,
			now: options.clock.now,
		});

	const complete = async (call: TProviderCall): Promise<TProviderResult> => {
		const parsed = await readJson(await post(call, false), ollamaMessageSchema, call.signal);
		return {
			text: parsed.message?.content ?? "",
			finishReason: ollamaFinish(parsed.done_reason),
			usage: ollamaUsage(parsed),
		};
	};

	const stream = async function* (call: TProviderCall): AsyncGenerator<TProviderEvent> {
		const response = await post(call, true);
		for await (const line of guardStream(
			parseNdjson(responseBody(response), ollamaMessageSchema),
			call.signal,
		)) {
			const text = line.message?.content ?? "";
			if (text !== "") {
				yield deltaEvent(text);
			}
			if (line.done) {
				yield finishEvent(ollamaFinish(line.done_reason));
				yield usageEvent(ollamaUsage(line));
				return;
			}
		}
	};

	return { id: options.id, kind: PROVIDER_KIND.OLLAMA, trust: options.trust, complete, stream };
};
