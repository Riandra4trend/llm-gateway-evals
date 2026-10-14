import { ATTEMPT_OUTCOME, MS_PER_SECOND, type TAttemptOutcome } from "@lge/contracts";
import { match, P } from "ts-pattern";

export class EProviderError extends Error {
	readonly outcome: TAttemptOutcome;
	readonly status: number | null;
	readonly retryAfterMs: number | null;

	constructor(outcome: TAttemptOutcome, status: number | null = null, retryAfterMs: number | null = null) {
		super(outcome);
		this.name = new.target.name;
		this.outcome = outcome;
		this.status = status;
		this.retryAfterMs = retryAfterMs;
	}
}

export const providerError = (
	outcome: TAttemptOutcome,
	status: number | null = null,
	retryAfterMs: number | null = null,
): EProviderError => new EProviderError(outcome, status, retryAfterMs);

export const outcomeFromStatus = (status: number): TAttemptOutcome =>
	match(status)
		.with(429, () => ATTEMPT_OUTCOME.RATE_LIMITED)
		.with(529, () => ATTEMPT_OUTCOME.OVERLOADED)
		.with(408, () => ATTEMPT_OUTCOME.TIMEOUT)
		.with(401, 403, () => ATTEMPT_OUTCOME.AUTH)
		.with(P.number.between(500, 599), () => ATTEMPT_OUTCOME.SERVER_ERROR)
		.with(P.number.between(400, 499), () => ATTEMPT_OUTCOME.BAD_REQUEST)
		.otherwise(() => ATTEMPT_OUTCOME.INVALID_RESPONSE);

export const parseRetryAfterMs = (header: string | null, now: number): number | null => {
	if (header === null || header.trim() === "") {
		return null;
	}
	const seconds = Number(header);
	if (Number.isFinite(seconds)) {
		return Math.max(0, Math.round(seconds * MS_PER_SECOND));
	}
	const date = Date.parse(header);
	return Number.isNaN(date) ? null : Math.max(0, date - now);
};

export const toProviderError = (error: unknown, signal: AbortSignal): EProviderError =>
	match(error)
		.when(
			(value) => value instanceof EProviderError,
			(value) => value as EProviderError,
		)
		.when(
			() => signal.aborted && signal.reason instanceof EProviderError,
			() => signal.reason as EProviderError,
		)
		.when(
			() => signal.aborted,
			() => providerError(ATTEMPT_OUTCOME.ABORTED),
		)
		.otherwise(() => providerError(ATTEMPT_OUTCOME.NETWORK));
