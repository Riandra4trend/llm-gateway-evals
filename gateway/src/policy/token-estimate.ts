import { A } from "@mobily/ts-belt";

export const BYTES_PER_TOKEN_ESTIMATE = 3;
export const MESSAGE_OVERHEAD_TOKENS = 4;
export const REPLY_PRIMING_TOKENS = 3;

const encoder = new TextEncoder();

export const estimateTextTokens = (text: string): number =>
	Math.ceil(encoder.encode(text).length / BYTES_PER_TOKEN_ESTIMATE);

export const estimatePromptTokens = (messages: ReadonlyArray<{ content: string }>): number =>
	A.reduce(
		messages,
		REPLY_PRIMING_TOKENS,
		(sum, message) => sum + MESSAGE_OVERHEAD_TOKENS + estimateTextTokens(message.content),
	);
