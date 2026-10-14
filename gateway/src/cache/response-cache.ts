import type { TFinishReason } from "@lge/contracts";
import type { TClock } from "../platform/clock";

export type TCachedCompletion = {
	text: string;
	finishReason: TFinishReason;
	inputTokens: number;
	outputTokens: number;
	providerId: string;
	model: string;
	storedAt: number;
};

export type TResponseCache = {
	get: (key: string) => TCachedCompletion | undefined;
	set: (key: string, value: TCachedCompletion) => void;
	size: () => number;
};

export type TResponseCacheOptions = {
	ttlMs: number;
	maxEntries: number;
};

export const createMemoryResponseCache = (options: TResponseCacheOptions, clock: TClock): TResponseCache => {
	const entries = new Map<string, TCachedCompletion>();

	const get = (key: string): TCachedCompletion | undefined => {
		const entry = entries.get(key);
		if (entry === undefined) {
			return undefined;
		}
		entries.delete(key);
		if (clock.now() - entry.storedAt >= options.ttlMs) {
			return undefined;
		}
		entries.set(key, entry);
		return entry;
	};

	const set = (key: string, value: TCachedCompletion): void => {
		entries.delete(key);
		entries.set(key, value);
		if (entries.size > options.maxEntries) {
			const oldest = entries.keys().next().value;
			if (oldest !== undefined) {
				entries.delete(oldest);
			}
		}
	};

	return { get, set, size: (): number => entries.size };
};
