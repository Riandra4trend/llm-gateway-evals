import { A } from "@mobily/ts-belt";
import { sleepWithTimer, type TCancel, type TClock } from "./clock";

type TScheduled = {
	at: number;
	seq: number;
	callback: () => void;
};

export type TVirtualClock = TClock & {
	advanceTo: (timeMs: number) => Promise<void>;
	advanceBy: (deltaMs: number) => Promise<void>;
	pendingTimers: () => number;
};

export type TVirtualClockOptions = {
	autoAdvance: boolean;
};

const QUIET_TICKS_BEFORE_FIRING = 2;

const nextTick = (): Promise<void> =>
	new Promise<void>((resolve): void => {
		setImmediate(resolve);
	});

export const createVirtualClock = (
	startMs: number,
	options: TVirtualClockOptions = { autoAdvance: true },
): TVirtualClock => {
	let current = startMs;
	let sequence = 0;
	let activity = 0;
	let timers: ReadonlyArray<TScheduled> = [];
	let pumping = false;

	const earliest = (): TScheduled | undefined =>
		A.head(A.sort(timers, (left, right) => left.at - right.at || left.seq - right.seq)) ?? undefined;

	const fire = (timer: TScheduled): void => {
		timers = A.reject(timers, (candidate) => candidate.seq === timer.seq);
		current = Math.max(current, timer.at);
		activity += 1;
		timer.callback();
	};

	const pump = async (): Promise<void> => {
		pumping = true;
		let quietTicks = 0;
		let seenActivity = activity;
		while (A.isNotEmpty(timers)) {
			await nextTick();
			quietTicks = seenActivity === activity ? quietTicks + 1 : 0;
			seenActivity = activity;
			const next = earliest();
			if (next !== undefined && quietTicks >= QUIET_TICKS_BEFORE_FIRING) {
				fire(next);
				quietTicks = 0;
				seenActivity = activity;
			}
		}
		pumping = false;
	};

	const setTimer = (delayMs: number, callback: () => void): TCancel => {
		sequence += 1;
		activity += 1;
		const scheduled: TScheduled = { at: current + Math.max(0, Math.round(delayMs)), seq: sequence, callback };
		timers = A.append(timers, scheduled);
		if (options.autoAdvance && !pumping) {
			void pump();
		}
		return (): void => {
			activity += 1;
			timers = A.reject(timers, (candidate) => candidate.seq === scheduled.seq);
		};
	};

	const advanceTo = async (timeMs: number): Promise<void> => {
		let next = earliest();
		while (next !== undefined && next.at <= timeMs) {
			fire(next);
			await nextTick();
			next = earliest();
		}
		current = Math.max(current, Math.round(timeMs));
	};

	return {
		now: (): number => current,
		setTimer,
		sleep: (delayMs: number, signal?: AbortSignal): Promise<void> =>
			sleepWithTimer(setTimer, delayMs, signal),
		advanceTo,
		advanceBy: (deltaMs: number): Promise<void> => advanceTo(current + deltaMs),
		pendingTimers: (): number => A.length(timers),
	};
};
