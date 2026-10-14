import { ATTEMPT_OUTCOME, HEADER, PROVIDER_KIND } from "@lge/contracts";
import { A } from "@mobily/ts-belt";
import { type TAdapterOptions, trimTrailingSlash } from "../adapter-options";
import { guardStream, parseJsonText, postJson, readJson, responseBody } from "../http/post";
import { parseSse } from "../http/sse";
import { providerError } from "../provider-error";
import {
	deltaEvent,
	finishEvent,
	type TProviderAdapter,
	type TProviderCall,
	type TProviderEvent,
	type TProviderResult,
	usageEvent,
} from "../provider-types";
import {
	OPENAI_DONE,
	OPENAI_PATH,
	openAiBody,
	openAiChunkSchema,
	openAiFinish,
	openAiResponseSchema,
	openAiUsage,
	type TOpenAiChunk,
} from "./openai-wire";

const BEARER = "Bearer ";

const chunkEvents = (chunk: TOpenAiChunk): ReadonlyArray<TProviderEvent> => {
	if (chunk.error !== undefined) {
		throw providerError(ATTEMPT_OUTCOME.SERVER_ERROR);
	}
	const choice = A.head(chunk.choices ?? []);
	const text = choice?.delta?.content ?? "";
	const usage = openAiUsage(chunk.usage);
	return [
		...(text === "" ? [] : [deltaEvent(text)]),
		...(choice?.finish_reason ? [finishEvent(openAiFinish(choice.finish_reason))] : []),
		...(usage === null ? [] : [usageEvent(usage)]),
	];
};

export const createOpenAiAdapter = (options: TAdapterOptions): TProviderAdapter => {
	const url = `${trimTrailingSlash(options.baseUrl)}${OPENAI_PATH.CHAT}`;
	const headers: Record<string, string> =
		options.apiKey === null ? {} : { [HEADER.AUTHORIZATION]: BEARER + options.apiKey };

	const post = (call: TProviderCall, stream: boolean): Promise<Response> =>
		postJson({
			fetch: options.fetch,
			url,
			headers,
			body: openAiBody(call, stream),
			signal: call.signal,
			now: options.clock.now,
		});

	const complete = async (call: TProviderCall): Promise<TProviderResult> => {
		const parsed = await readJson(await post(call, false), openAiResponseSchema, call.signal);
		const choice = parsed.choices[0];
		return {
			text: choice?.message.content ?? "",
			finishReason: openAiFinish(choice?.finish_reason),
			usage: openAiUsage(parsed.usage),
		};
	};

	const stream = async function* (call: TProviderCall): AsyncGenerator<TProviderEvent> {
		const response = await post(call, true);
		for await (const event of guardStream(parseSse(responseBody(response)), call.signal)) {
			if (event.data === OPENAI_DONE) {
				return;
			}
			yield* chunkEvents(parseJsonText(event.data, openAiChunkSchema));
		}
	};

	return { id: options.id, kind: PROVIDER_KIND.OPENAI, trust: options.trust, complete, stream };
};
