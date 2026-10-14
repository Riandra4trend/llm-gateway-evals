import {
	ATTEMPT_OUTCOME,
	CHAT_ROLE,
	FINISH_REASON,
	mapPresent,
	type TAttemptOutcome,
	type TFinishReason,
} from "@lge/contracts";
import { A } from "@mobily/ts-belt";
import { match } from "ts-pattern";
import { z } from "zod";
import { optionalField, optionalList } from "../adapter-options";
import type { TProviderCall, TProviderMessage } from "../provider-types";

export const ANTHROPIC_PATH = { MESSAGES: "/messages" } as const;
export const ANTHROPIC_HEADER = { API_KEY: "x-api-key", VERSION: "anthropic-version" } as const;
export const ANTHROPIC_API_VERSION = "2023-06-01";

export const ANTHROPIC_EVENT = {
	MESSAGE_START: "message_start",
	CONTENT_DELTA: "content_block_delta",
	MESSAGE_DELTA: "message_delta",
	MESSAGE_STOP: "message_stop",
	ERROR: "error",
} as const;

const ANTHROPIC_STOP = { MAX_TOKENS: "max_tokens", REFUSAL: "refusal" } as const;
const ANTHROPIC_ERROR = { OVERLOADED: "overloaded_error", RATE_LIMIT: "rate_limit_error" } as const;
const TEXT_BLOCK = "text";
const TURN_SEPARATOR = "\n\n";

export const anthropicResponseSchema = z.object({
	content: z.array(z.object({ type: z.string(), text: z.string().optional() })),
	stop_reason: z.string().nullable(),
	usage: z.object({ input_tokens: z.number(), output_tokens: z.number() }),
});

export const anthropicEventSchema = z.object({
	type: z.string(),
	message: z.object({ usage: z.object({ input_tokens: z.number().optional() }).optional() }).optional(),
	delta: z
		.object({
			type: z.string().optional(),
			text: z.string().optional(),
			stop_reason: z.string().nullable().optional(),
		})
		.optional(),
	usage: z.object({ output_tokens: z.number().optional() }).optional(),
	error: z.object({ type: z.string().optional() }).optional(),
});
export type TAnthropicEvent = z.infer<typeof anthropicEventSchema>;

export const anthropicFinish = (reason: string | null | undefined): TFinishReason =>
	match(reason)
		.with(ANTHROPIC_STOP.MAX_TOKENS, () => FINISH_REASON.LENGTH)
		.with(ANTHROPIC_STOP.REFUSAL, () => FINISH_REASON.CONTENT_FILTER)
		.otherwise(() => FINISH_REASON.STOP);

export const anthropicErrorOutcome = (type: string | undefined): TAttemptOutcome =>
	match(type)
		.with(ANTHROPIC_ERROR.OVERLOADED, () => ATTEMPT_OUTCOME.OVERLOADED)
		.with(ANTHROPIC_ERROR.RATE_LIMIT, () => ATTEMPT_OUTCOME.RATE_LIMITED)
		.otherwise(() => ATTEMPT_OUTCOME.SERVER_ERROR);

export const anthropicText = (content: z.infer<typeof anthropicResponseSchema>["content"]): string =>
	A.join(
		mapPresent(content, (block) => (block.type === TEXT_BLOCK ? block.text : undefined)),
		"",
	);

const mergeTurns = (messages: ReadonlyArray<TProviderMessage>): ReadonlyArray<TProviderMessage> =>
	A.reduce(messages, [] as ReadonlyArray<TProviderMessage>, (merged, message) => {
		const last = A.last(merged);
		return last !== undefined && last !== null && last.role === message.role
			? A.append(A.initOrEmpty(merged), { ...last, content: last.content + TURN_SEPARATOR + message.content })
			: A.append(merged, message);
	});

export const anthropicBody = (call: TProviderCall, stream: boolean): Record<string, unknown> => {
	const system = A.filter(call.messages, (message) => message.role === CHAT_ROLE.SYSTEM);
	const turns = A.reject(call.messages, (message) => message.role === CHAT_ROLE.SYSTEM);
	return {
		model: call.model,
		max_tokens: call.maxTokens,
		messages: mergeTurns(turns),
		...(A.isEmpty(system)
			? {}
			: {
					system: A.join(
						A.map(system, (message) => message.content),
						TURN_SEPARATOR,
					),
				}),
		...optionalField("temperature", call.temperature),
		...optionalField("top_p", call.topP),
		...optionalList("stop_sequences", call.stop),
		...(stream ? { stream: true } : {}),
	};
};
