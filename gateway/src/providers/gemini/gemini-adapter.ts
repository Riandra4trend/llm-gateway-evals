import { PROVIDER_KIND } from "@lge/contracts";
import { type TAdapterOptions, trimTrailingSlash } from "../adapter-options";
import { guardStream, parseJsonText, postJson, readJson, responseBody } from "../http/post";
import { parseSse } from "../http/sse";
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
import {
	GEMINI_HEADER,
	GEMINI_PATH,
	geminiBody,
	geminiFinish,
	geminiResponseSchema,
	geminiText,
	geminiUsage,
} from "./gemini-wire";

export const createGeminiAdapter = (options: TAdapterOptions): TProviderAdapter => {
	const modelUrl = (model: string): string =>
		`${trimTrailingSlash(options.baseUrl)}${GEMINI_PATH.MODELS}${encodeURIComponent(model)}`;
	const headers: Record<string, string> =
		options.apiKey === null ? {} : { [GEMINI_HEADER.API_KEY]: options.apiKey };

	const post = (call: TProviderCall, suffix: string): Promise<Response> =>
		postJson({
			fetch: options.fetch,
			url: modelUrl(call.model) + suffix,
			headers,
			body: geminiBody(call),
			signal: call.signal,
			now: options.clock.now,
		});

	const complete = async (call: TProviderCall): Promise<TProviderResult> => {
		const parsed = await readJson(await post(call, GEMINI_PATH.GENERATE), geminiResponseSchema, call.signal);
		return {
			text: geminiText(parsed),
			finishReason: geminiFinish(parsed.candidates?.[0]?.finishReason),
			usage: geminiUsage(parsed),
		};
	};

	const stream = async function* (call: TProviderCall): AsyncGenerator<TProviderEvent> {
		const response = await post(call, GEMINI_PATH.STREAM);
		let finishReason: string | undefined;
		let usage: TProviderUsage | null = null;
		for await (const event of guardStream(parseSse(responseBody(response)), call.signal)) {
			const chunk = parseJsonText(event.data, geminiResponseSchema);
			const text = geminiText(chunk);
			finishReason = chunk.candidates?.[0]?.finishReason ?? finishReason;
			usage = geminiUsage(chunk) ?? usage;
			if (text !== "") {
				yield deltaEvent(text);
			}
		}
		yield finishEvent(geminiFinish(finishReason));
		if (usage !== null) {
			yield usageEvent(usage);
		}
	};

	return { id: options.id, kind: PROVIDER_KIND.GEMINI, trust: options.trust, complete, stream };
};
