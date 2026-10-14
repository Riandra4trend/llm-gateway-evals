import { A, G } from "@mobily/ts-belt";

export const mapPresent = <T, R>(
	items: ReadonlyArray<T>,
	select: (item: T) => R | null | undefined,
): ReadonlyArray<R> => A.filter(A.map(items, select), G.isNotNullable) as ReadonlyArray<R>;
