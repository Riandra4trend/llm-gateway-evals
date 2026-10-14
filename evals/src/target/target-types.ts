import type { TJudge } from "../graders";

export type TVariantSpec = {
	label: string;
	model: string;
	prompt: string;
	promptVersion: number;
};

export type TCompletion = {
	output: string;
	latencyMs: number;
	costMicroIdr: number;
	errorCode: string | null;
};

export type TEvalTarget = {
	resolveVersion: (prompt: string, reference: string) => Promise<number>;
	complete: (variant: TVariantSpec, variables: Readonly<Record<string, string>>) => Promise<TCompletion>;
	judge: TJudge;
};

export type TFetch = (url: string, init: RequestInit) => Promise<Response>;

export const VERSION_REFERENCE = /^v(\d+)$/;
