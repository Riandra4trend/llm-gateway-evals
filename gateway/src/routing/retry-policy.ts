import { ATTEMPT_OUTCOME, type TAttemptOutcome } from "@lge/contracts";
import { match } from "ts-pattern";

export type TRetryOptions = {
	baseDelayMs: number;
	maxDelayMs: number;
};

export type TOutcomePolicy = {
	retrySameProvider: boolean;
	tryNextProvider: boolean;
	countsAgainstProvider: boolean;
};

const TRANSIENT: TOutcomePolicy = {
	retrySameProvider: true,
	tryNextProvider: true,
	countsAgainstProvider: true,
};
const PROVIDER_FAULT: TOutcomePolicy = {
	retrySameProvider: false,
	tryNextProvider: true,
	countsAgainstProvider: true,
};
const STOP: TOutcomePolicy = {
	retrySameProvider: false,
	tryNextProvider: false,
	countsAgainstProvider: false,
};

export const policyFor = (outcome: TAttemptOutcome): TOutcomePolicy =>
	match(outcome)
		.with(
			ATTEMPT_OUTCOME.TIMEOUT,
			ATTEMPT_OUTCOME.SERVER_ERROR,
			ATTEMPT_OUTCOME.RATE_LIMITED,
			ATTEMPT_OUTCOME.OVERLOADED,
			ATTEMPT_OUTCOME.NETWORK,
			ATTEMPT_OUTCOME.STALLED,
			() => TRANSIENT,
		)
		.with(ATTEMPT_OUTCOME.AUTH, ATTEMPT_OUTCOME.INVALID_RESPONSE, () => PROVIDER_FAULT)
		.with(
			ATTEMPT_OUTCOME.BAD_REQUEST,
			ATTEMPT_OUTCOME.ABORTED,
			ATTEMPT_OUTCOME.CIRCUIT_OPEN,
			ATTEMPT_OUTCOME.OK,
			() => STOP,
		)
		.exhaustive();

export const backoffDelayMs = (
	retry: number,
	options: TRetryOptions,
	random: () => number,
	retryAfterMs: number | null,
): number => {
	const ceiling = Math.min(options.maxDelayMs, options.baseDelayMs * 2 ** retry);
	const jittered = Math.round(random() * ceiling);
	return retryAfterMs === null ? jittered : Math.max(retryAfterMs, jittered);
};
