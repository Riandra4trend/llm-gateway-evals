import { rupiahToMicro, type TMonthWindow, wibMonthWindow } from "@lge/contracts";
import type { TClock } from "../platform/clock";

export type TReservation = {
	id: number;
	keyId: string;
	amountMicro: number;
	monthKey: string;
};

export type TBudgetDecision =
	| { ok: true; reservation: TReservation; remainingMicro: number }
	| { ok: false; spentMicro: number; reservedMicro: number; budgetMicro: number; requestedMicro: number };

export type TBudgetUsage = {
	spentMicro: number;
	reservedMicro: number;
	monthKey: string;
};

export type TBudgetLedger = {
	reserve: (keyId: string, budgetIdr: number, amountMicro: number) => TBudgetDecision;
	settle: (reservation: TReservation, actualMicro: number) => number;
	release: (reservation: TReservation) => void;
	usage: (keyId: string) => TBudgetUsage;
};

export type TSpendLoader = (keyId: string, window: TMonthWindow) => number;

export const createBudgetLedger = (clock: TClock, loadSpend: TSpendLoader): TBudgetLedger => {
	const spent = new Map<string, number>();
	const reserved = new Map<string, number>();
	let monthKey = "";
	let sequence = 0;

	const currentWindow = (): TMonthWindow => {
		const window = wibMonthWindow(clock.now());
		if (window.key !== monthKey) {
			monthKey = window.key;
			spent.clear();
		}
		return window;
	};

	const spentFor = (keyId: string, window: TMonthWindow): number => {
		const known = spent.get(keyId);
		if (known !== undefined) {
			return known;
		}
		const loaded = loadSpend(keyId, window);
		spent.set(keyId, loaded);
		return loaded;
	};

	const reserve = (keyId: string, budgetIdr: number, amountMicro: number): TBudgetDecision => {
		const window = currentWindow();
		const spentMicro = spentFor(keyId, window);
		const reservedMicro = reserved.get(keyId) ?? 0;
		const budgetMicro = rupiahToMicro(budgetIdr);
		if (amountMicro > 0 && spentMicro + reservedMicro + amountMicro > budgetMicro) {
			return { ok: false, spentMicro, reservedMicro, budgetMicro, requestedMicro: amountMicro };
		}
		sequence += 1;
		reserved.set(keyId, reservedMicro + amountMicro);
		return {
			ok: true,
			reservation: { id: sequence, keyId, amountMicro, monthKey: window.key },
			remainingMicro: budgetMicro - spentMicro - reservedMicro - amountMicro,
		};
	};

	const release = (reservation: TReservation): void => {
		reserved.set(
			reservation.keyId,
			Math.max(0, (reserved.get(reservation.keyId) ?? 0) - reservation.amountMicro),
		);
	};

	const settle = (reservation: TReservation, actualMicro: number): number => {
		const window = currentWindow();
		release(reservation);
		if (reservation.monthKey === window.key) {
			spent.set(reservation.keyId, spentFor(reservation.keyId, window) + actualMicro);
		}
		return Math.max(0, actualMicro - reservation.amountMicro);
	};

	const usage = (keyId: string): TBudgetUsage => {
		const window = currentWindow();
		return {
			spentMicro: spentFor(keyId, window),
			reservedMicro: reserved.get(keyId) ?? 0,
			monthKey: window.key,
		};
	};

	return { reserve, settle, release, usage };
};
