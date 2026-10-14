import type { TProviderTrust } from "@lge/contracts";
import type { TClock } from "../platform/clock";
import type { TFetch } from "./http/post";

export type TAdapterOptions = {
	id: string;
	trust: TProviderTrust;
	baseUrl: string;
	apiKey: string | null;
	fetch: TFetch;
	clock: TClock;
};

export const trimTrailingSlash = (url: string): string => url.replace(/\/+$/, "");

export const optionalField = <K extends string, V>(
	key: K,
	value: V | null | undefined,
): Partial<Record<K, V>> => (value === null || value === undefined ? {} : ({ [key]: value } as Record<K, V>));

export const optionalList = <K extends string, V>(
	key: K,
	values: ReadonlyArray<V>,
): Partial<Record<K, ReadonlyArray<V>>> =>
	values.length === 0 ? {} : ({ [key]: values } as Record<K, ReadonlyArray<V>>);
