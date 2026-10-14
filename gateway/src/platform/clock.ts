export type TCancel = () => void;

export type TClock = {
	now: () => number;
	setTimer: (delayMs: number, callback: () => void) => TCancel;
	sleep: (delayMs: number, signal?: AbortSignal) => Promise<void>;
};

export const ABORT_ERROR_NAME = "AbortError";

export const abortReason = (signal: AbortSignal): unknown =>
	signal.reason ?? new DOMException(ABORT_ERROR_NAME, ABORT_ERROR_NAME);

export const sleepWithTimer = (
	setTimer: TClock["setTimer"],
	delayMs: number,
	signal?: AbortSignal,
): Promise<void> =>
	new Promise<void>((resolve, reject): void => {
		if (signal?.aborted) {
			reject(abortReason(signal));
			return;
		}
		const onAbort = (): void => {
			cancel();
			reject(abortReason(signal as AbortSignal));
		};
		const cancel = setTimer(Math.max(0, delayMs), (): void => {
			signal?.removeEventListener("abort", onAbort);
			resolve();
		});
		signal?.addEventListener("abort", onAbort, { once: true });
	});

const systemSetTimer = (delayMs: number, callback: () => void): TCancel => {
	const handle = setTimeout(callback, Math.max(0, delayMs));
	return (): void => clearTimeout(handle);
};

export const systemClock: TClock = {
	now: (): number => Date.now(),
	setTimer: systemSetTimer,
	sleep: (delayMs: number, signal?: AbortSignal): Promise<void> =>
		sleepWithTimer(systemSetTimer, delayMs, signal),
};
