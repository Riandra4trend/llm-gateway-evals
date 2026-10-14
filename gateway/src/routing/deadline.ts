import { ATTEMPT_OUTCOME } from "@lge/contracts";
import type { TClock } from "../platform/clock";
import { EProviderError, providerError } from "../providers/provider-error";

export type TDeadline = {
	expiresAt: number;
	remainingMs: () => number;
	signal: AbortSignal;
	expired: () => boolean;
	clientGone: () => boolean;
	dispose: () => void;
};

export const linkedController = (
	parent: AbortSignal,
): { controller: AbortController; unlink: () => void } => {
	const controller = new AbortController();
	const forward = (): void => controller.abort(parent.reason);
	if (parent.aborted) {
		forward();
	}
	parent.addEventListener("abort", forward, { once: true });
	return { controller, unlink: (): void => parent.removeEventListener("abort", forward) };
};

export const createDeadline = (clock: TClock, budgetMs: number, client: AbortSignal): TDeadline => {
	const controller = new AbortController();
	const expiresAt = clock.now() + budgetMs;
	const onClientAbort = (): void => controller.abort(providerError(ATTEMPT_OUTCOME.ABORTED));
	const cancelTimer = clock.setTimer(budgetMs, (): void =>
		controller.abort(providerError(ATTEMPT_OUTCOME.TIMEOUT)),
	);
	if (client.aborted) {
		onClientAbort();
	}
	client.addEventListener("abort", onClientAbort, { once: true });
	const reasonIs = (outcome: string): boolean =>
		controller.signal.aborted &&
		controller.signal.reason instanceof EProviderError &&
		controller.signal.reason.outcome === outcome;
	return {
		expiresAt,
		remainingMs: (): number => Math.max(0, expiresAt - clock.now()),
		signal: controller.signal,
		expired: (): boolean => reasonIs(ATTEMPT_OUTCOME.TIMEOUT) || clock.now() >= expiresAt,
		clientGone: (): boolean => reasonIs(ATTEMPT_OUTCOME.ABORTED),
		dispose: (): void => {
			cancelTimer();
			client.removeEventListener("abort", onClientAbort);
		},
	};
};
