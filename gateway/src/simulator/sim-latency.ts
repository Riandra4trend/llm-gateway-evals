import { A } from "@mobily/ts-belt";
import { SIM_FAULT, type TFaultWindow, type TModelProfile, type TSimFault } from "./sim-types";

export const SIM_MODEL_PROFILES: Readonly<Record<string, TModelProfile>> = {
	"sim-fast": { firstTokenMs: 420, msPerToken: 14, quality: 0.9 },
	"sim-balanced": { firstTokenMs: 560, msPerToken: 12, quality: 0.93 },
	"sim-pro": { firstTokenMs: 950, msPerToken: 21, quality: 0.97 },
	"sim-flash": { firstTokenMs: 360, msPerToken: 9, quality: 0.87 },
	"sim-lite": { firstTokenMs: 240, msPerToken: 7, quality: 0.66 },
	"sim-local-8b": { firstTokenMs: 1_150, msPerToken: 36, quality: 0.7 },
};

const DEFAULT_PROFILE: TModelProfile = { firstTokenMs: 500, msPerToken: 15, quality: 0.85 };
const INPUT_MS_PER_TOKEN = 0.12;
const TAIL_PROBABILITY = 0.03;
const TAIL_FACTOR = 2.6;
const SLOW_FACTOR = 5;
const JITTER_FLOOR = 0.7;
const JITTER_SPAN = 0.6;

export type TLatencyPlan = {
	firstTokenMs: number;
	perTokenMs: number;
};

export type TFaultPlan = {
	windows: ReadonlyArray<TFaultWindow>;
	backgroundErrorRate: number;
};

export const NO_FAULTS: TFaultPlan = { windows: [], backgroundErrorRate: 0 };

export const profileOf = (model: string): TModelProfile => SIM_MODEL_PROFILES[model] ?? DEFAULT_PROFILE;

export const latencyPlan = (
	profile: TModelProfile,
	inputTokens: number,
	random: () => number,
	slow: boolean,
): TLatencyPlan => {
	const jitter = JITTER_FLOOR + random() * JITTER_SPAN;
	const tail = random() < TAIL_PROBABILITY ? TAIL_FACTOR : 1;
	const slowFactor = slow ? SLOW_FACTOR : 1;
	return {
		firstTokenMs: Math.round(
			(profile.firstTokenMs + inputTokens * INPUT_MS_PER_TOKEN) * jitter * tail * slowFactor,
		),
		perTokenMs: profile.msPerToken * jitter * slowFactor,
	};
};

export const faultFor = (
	plan: TFaultPlan,
	providerId: string,
	now: number,
	random: () => number,
): TSimFault | null => {
	const window = A.find(
		plan.windows,
		(candidate) => candidate.providerId === providerId && now >= candidate.from && now < candidate.to,
	);
	if (window !== undefined && window !== null && random() < window.rate) {
		return window.fault;
	}
	return random() < plan.backgroundErrorRate ? SIM_FAULT.SERVER_ERROR : null;
};
