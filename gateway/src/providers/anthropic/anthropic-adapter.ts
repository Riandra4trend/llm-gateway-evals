import { PROVIDER_KIND } from "@lge/contracts";
import { match } from "ts-pattern";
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
	ANTHROPIC_API_VERSION,
	ANTHROPIC_EVENT,
	ANTHROPIC_HEADER,
	ANTHROPIC_PATH,
	anthropicBody,
	anthropicErrorOutcome,
	anthropicEventSchema,
	anthropicFinish,
	anthropicResponseSchema,
	anthropicText,
	type TAnthropicEvent,
} from "./anthropic-wire";

type TStep = readonly [TStreamState, ReadonlyArray<TProviderEvent>];

type TStreamState = {
	inputTokens: number;
	outputTokens: number;
	stopReason: string | null;
};

const step = (state: TStreamState, event: TAnthropicEvent): TStep =>
	match(event.type)
		.with(
			ANTHROPIC_EVENT.MESSAGE_START,
			(): TStep => [{ ...state, inputTokens: event.message?.usage?.input_tokens ?? 0 }, []],
		)
		.with(
			ANTHROPIC_EVENT.CONTENT_DELTA,
			(): TStep => [state, event.delta?.text ? [deltaEvent(event.delta.text)] : []],
		)
		.with(
			ANTHROPIC_EVENT.MESSAGE_DELTA,
			(): TStep => [
				{
					...state,
					outputTokens: event.usage?.output_tokens ?? state.outputTokens,
					stopReason: event.delta?.stop_reason ?? state.stopReason,
				},
				[],
			],
		)
		.with(
			ANTHROPIC_EVENT.MESSAGE_STOP,
			(): TStep => [
				state,
				[
					finishEvent(anthropicFinish(state.stopReason)),
					usageEvent({ inputTokens: state.inputTokens, outputTokens: state.outputTokens }),
				],
			],
		)
		.with(ANTHROPIC_EVENT.ERROR, (): never => {
			throw providerError(anthropicErrorOutcome(event.error?.type));
		})
		.otherwise((): TStep => [state, []]);

export const createAnthropicAdapter = (options: TAdapterOptions): TProviderAdapter => {
	const url = `${trimTrailingSlash(options.baseUrl)}${ANTHROPIC_PATH.MESSAGES}`;
	const headers = {
		[ANTHROPIC_HEADER.VERSION]: ANTHROPIC_API_VERSION,
		...(options.apiKey === null ? {} : { [ANTHROPIC_HEADER.API_KEY]: options.apiKey }),
	};

	const post = (call: TProviderCall, stream: boolean): Promise<Response> =>
		postJson({
			fetch: options.fetch,
			url,
			headers,
			body: anthropicBody(call, stream),
			signal: call.signal,
			now: options.clock.now,
		});

	const complete = async (call: TProviderCall): Promise<TProviderResult> => {
		const parsed = await readJson(await post(call, false), anthropicResponseSchema, call.signal);
		return {
			text: anthropicText(parsed.content),
			finishReason: anthropicFinish(parsed.stop_reason),
			usage: { inputTokens: parsed.usage.input_tokens, outputTokens: parsed.usage.output_tokens },
		};
	};

	const stream = async function* (call: TProviderCall): AsyncGenerator<TProviderEvent> {
		const response = await post(call, true);
		let state: TStreamState = { inputTokens: 0, outputTokens: 0, stopReason: null };
		for await (const event of guardStream(parseSse(responseBody(response)), call.signal)) {
			const [next, events] = step(state, parseJsonText(event.data, anthropicEventSchema));
			state = next;
			yield* events;
		}
	};

	return { id: options.id, kind: PROVIDER_KIND.ANTHROPIC, trust: options.trust, complete, stream };
};
