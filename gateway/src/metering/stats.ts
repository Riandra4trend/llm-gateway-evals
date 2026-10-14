import { A } from "@mobily/ts-belt";

export const percentile = (values: ReadonlyArray<number>, fraction: number): number | null => {
	if (A.isEmpty(values)) {
		return null;
	}
	const sorted = A.sort(values, (left, right) => left - right);
	const index = Math.min(A.length(sorted) - 1, Math.max(0, Math.ceil(fraction * A.length(sorted)) - 1));
	return A.get(sorted, index) ?? null;
};

export const ratio = (part: number, whole: number): number => (whole === 0 ? 0 : part / whole);

export const sumBy = <T>(items: ReadonlyArray<T>, value: (item: T) => number): number =>
	A.reduce(items, 0, (sum, item) => sum + value(item));
