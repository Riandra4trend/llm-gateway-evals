import { MS_PER_DAY, MS_PER_HOUR, MS_PER_MINUTE } from "@lge/contracts";
import { SIM_FAULT, type TFaultPlan, type TFaultWindow } from "@lge/gateway";

const BACKGROUND_ERROR_RATE = 0.004;

export const DEMO_PROVIDER = {
	OPENAI: "openai-sim",
	ANTHROPIC: "anthropic-sim",
	GEMINI: "gemini-sim",
	OLLAMA: "ollama-sim",
} as const;

const window = (
	todayStart: number,
	providerId: string,
	daysAgo: number,
	hourWib: number,
	minutes: number,
	fault: TFaultWindow["fault"],
	rate: number,
): TFaultWindow => {
	const from = todayStart - daysAgo * MS_PER_DAY + hourWib * MS_PER_HOUR;
	return { providerId, from, to: from + minutes * MS_PER_MINUTE, fault, rate };
};

export const incidentPlan = (todayStart: number): TFaultPlan => ({
	backgroundErrorRate: BACKGROUND_ERROR_RATE,
	windows: [
		window(todayStart, DEMO_PROVIDER.OLLAMA, 5, 9, 12, SIM_FAULT.HANG, 0.5),
		window(todayStart, DEMO_PROVIDER.GEMINI, 4, 10, 20, SIM_FAULT.RATE_LIMITED, 0.7),
		window(todayStart, DEMO_PROVIDER.OPENAI, 2, 14.08, 30, SIM_FAULT.SERVER_ERROR, 0.85),
		window(todayStart, DEMO_PROVIDER.ANTHROPIC, 1, 19, 25, SIM_FAULT.SLOW, 0.9),
		window(todayStart, DEMO_PROVIDER.OPENAI, 1, 10.5, 8, SIM_FAULT.RATE_LIMITED, 0.6),
		window(todayStart, DEMO_PROVIDER.ANTHROPIC, 3, 13.5, 40, SIM_FAULT.STALL, 0.5),
		window(todayStart, DEMO_PROVIDER.OPENAI, 1, 15, 20, SIM_FAULT.STALL, 0.3),
	],
});
