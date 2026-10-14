import { match } from "ts-pattern";

export const VIEW = {
	LOADING: "loading",
	ERROR: "error",
	EMPTY: "empty",
	READY: "ready",
} as const;

export type TViewState<T> =
	| { kind: typeof VIEW.LOADING }
	| { kind: typeof VIEW.ERROR; error: unknown }
	| { kind: typeof VIEW.EMPTY }
	| { kind: typeof VIEW.READY; data: T; stale: boolean };

export type TQueryLike<T> = {
	data: T | undefined;
	isError: boolean;
	error: unknown;
	isPlaceholderData?: boolean;
};

export const viewState = <T>(query: TQueryLike<T>, isEmpty: (data: T) => boolean): TViewState<T> => {
	const data = query.data;
	return match({ data, isError: query.isError })
		.with({ data: undefined, isError: true }, (): TViewState<T> => ({ kind: VIEW.ERROR, error: query.error }))
		.with({ data: undefined }, (): TViewState<T> => ({ kind: VIEW.LOADING }))
		.otherwise((): TViewState<T> => {
			const ready = data as T;
			return isEmpty(ready)
				? { kind: VIEW.EMPTY }
				: { kind: VIEW.READY, data: ready, stale: query.isPlaceholderData === true };
		});
};
