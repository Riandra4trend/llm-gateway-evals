import type { TProviderKind } from "@lge/contracts";

export type TSimTurn = {
	role: string;
	content: string;
};

export type TSimRequest = {
	vendor: TProviderKind;
	providerId: string;
	model: string;
	turns: ReadonlyArray<TSimTurn>;
	maxTokens: number;
	stream: boolean;
	jsonMode: boolean;
};

export type TSimReply = {
	text: string;
	truncated: boolean;
	inputTokens: number;
	outputTokens: number;
};

export const SIM_FAULT = {
	SERVER_ERROR: "server_error",
	RATE_LIMITED: "rate_limited",
	OVERLOADED: "overloaded",
	HANG: "hang",
	SLOW: "slow",
	STALL: "stall",
} as const;
export type TSimFault = (typeof SIM_FAULT)[keyof typeof SIM_FAULT];

export type TFaultWindow = {
	providerId: string;
	from: number;
	to: number;
	fault: TSimFault;
	rate: number;
};

export type TModelProfile = {
	firstTokenMs: number;
	msPerToken: number;
	quality: number;
};

export type TResponderInput = {
	model: string;
	turns: ReadonlyArray<TSimTurn>;
	jsonMode: boolean;
	quality: number;
};

export type TResponder = (input: TResponderInput) => string;
