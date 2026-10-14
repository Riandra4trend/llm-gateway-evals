import type { CHAT_ROLE, TChatRole, TFinishReason, TProviderKind, TProviderTrust } from "@lge/contracts";

export const PROVIDER_EVENT = {
	DELTA: "delta",
	USAGE: "usage",
	FINISH: "finish",
} as const;

export type TProviderRole = Exclude<TChatRole, typeof CHAT_ROLE.DEVELOPER>;

export type TProviderMessage = {
	role: TProviderRole;
	content: string;
};

export type TProviderCall = {
	model: string;
	messages: ReadonlyArray<TProviderMessage>;
	maxTokens: number;
	temperature: number | null;
	topP: number | null;
	stop: ReadonlyArray<string>;
	seed: number | null;
	jsonMode: boolean;
	signal: AbortSignal;
};

export type TProviderUsage = {
	inputTokens: number;
	outputTokens: number;
};

export type TProviderResult = {
	text: string;
	finishReason: TFinishReason;
	usage: TProviderUsage | null;
};

export type TProviderEvent =
	| { type: typeof PROVIDER_EVENT.DELTA; text: string }
	| { type: typeof PROVIDER_EVENT.USAGE; usage: TProviderUsage }
	| { type: typeof PROVIDER_EVENT.FINISH; reason: TFinishReason };

export type TProviderAdapter = {
	id: string;
	kind: TProviderKind;
	trust: TProviderTrust;
	complete: (call: TProviderCall) => Promise<TProviderResult>;
	stream: (call: TProviderCall) => AsyncIterable<TProviderEvent>;
};

export const deltaEvent = (text: string): TProviderEvent => ({ type: PROVIDER_EVENT.DELTA, text });

export const usageEvent = (usage: TProviderUsage): TProviderEvent => ({ type: PROVIDER_EVENT.USAGE, usage });

export const finishEvent = (reason: TFinishReason): TProviderEvent => ({
	type: PROVIDER_EVENT.FINISH,
	reason,
});
