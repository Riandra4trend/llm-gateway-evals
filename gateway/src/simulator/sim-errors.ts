import { HEADER, PROVIDER_KIND, type TProviderKind } from "@lge/contracts";
import { match } from "ts-pattern";
import { SIM_FAULT, type TSimFault } from "./sim-types";
import { SIM_WIRE as W } from "./sim-wire";

export type TSimErrorResponse = {
	status: number;
	body: unknown;
	headers: Readonly<Record<string, string>>;
};

const statusFor = (vendor: TProviderKind, fault: TSimFault): number =>
	match(fault)
		.with(SIM_FAULT.RATE_LIMITED, () => 429)
		.with(SIM_FAULT.OVERLOADED, () => (vendor === PROVIDER_KIND.ANTHROPIC ? 529 : 503))
		.otherwise(() => 500);

const anthropicType = (fault: TSimFault): string =>
	match(fault)
		.with(SIM_FAULT.RATE_LIMITED, () => W.ANTHROPIC_RATE_LIMIT)
		.with(SIM_FAULT.OVERLOADED, () => W.ANTHROPIC_OVERLOADED)
		.otherwise(() => W.ANTHROPIC_API_ERROR);

const geminiStatus = (fault: TSimFault): string =>
	match(fault)
		.with(SIM_FAULT.RATE_LIMITED, () => W.GEMINI_EXHAUSTED)
		.with(SIM_FAULT.OVERLOADED, () => W.GEMINI_UNAVAILABLE)
		.otherwise(() => W.GEMINI_INTERNAL);

export const simErrorResponse = (vendor: TProviderKind, fault: TSimFault): TSimErrorResponse => {
	const status = statusFor(vendor, fault);
	return {
		status,
		headers: fault === SIM_FAULT.RATE_LIMITED ? { [HEADER.RETRY_AFTER]: W.RETRY_AFTER_SECONDS } : {},
		body: match(vendor)
			.with(PROVIDER_KIND.ANTHROPIC, () => ({
				type: W.ANTHROPIC_ERROR,
				error: { type: anthropicType(fault), message: W.SIMULATED_FAILURE },
			}))
			.with(PROVIDER_KIND.GEMINI, () => ({
				error: { code: status, message: W.SIMULATED_FAILURE, status: geminiStatus(fault) },
			}))
			.with(PROVIDER_KIND.OLLAMA, () => ({ error: W.SIMULATED_FAILURE }))
			.otherwise(() => ({
				error: {
					message: W.SIMULATED_FAILURE,
					type: fault === SIM_FAULT.RATE_LIMITED ? W.RATE_LIMIT_ERROR : W.SERVER_ERROR,
				},
			})),
	};
};
