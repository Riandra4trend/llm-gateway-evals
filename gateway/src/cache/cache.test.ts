import { FINISH_REASON } from "@lge/contracts";
import { describe, expect, it } from "vitest";
import { createVirtualClock } from "../platform/virtual-clock";
import { cacheKeyFor, canonicalJson, type TCacheableRequest } from "./request-hash";
import { createMemoryResponseCache, type TCachedCompletion } from "./response-cache";

const base: TCacheableRequest = {
	scope: "customer-care",
	alias: "chat-default",
	messages: [
		{ role: "system", content: "Jawab singkat." },
		{ role: "user", content: "Berapa lama   pengiriman ke Medan?" },
	],
	maxTokens: 256,
	temperature: 0,
	topP: 1,
	stop: ["###", "END"],
	seed: null,
	jsonMode: false,
};

const entry = (storedAt: number): TCachedCompletion => ({
	text: "Dua hari kerja.",
	finishReason: FINISH_REASON.STOP,
	inputTokens: 20,
	outputTokens: 5,
	providerId: "openai",
	model: "gpt-4o-mini",
	storedAt,
});

describe("cacheKeyFor", () => {
	it("ignores key order, stop order and insignificant whitespace", () => {
		const reordered: TCacheableRequest = {
			jsonMode: false,
			seed: null,
			stop: ["END", "###"],
			topP: 1,
			temperature: 0,
			maxTokens: 256,
			messages: [
				{ role: "system", content: "  Jawab singkat.\n" },
				{ role: "user", content: "Berapa lama pengiriman ke Medan?" },
			],
			alias: "chat-default",
			scope: "customer-care",
		};
		expect(cacheKeyFor(reordered)).toBe(cacheKeyFor(base));
	});

	it("separates teams and sampling settings", () => {
		expect(cacheKeyFor({ ...base, scope: "risk" })).not.toBe(cacheKeyFor(base));
		expect(cacheKeyFor({ ...base, temperature: 0.7 })).not.toBe(cacheKeyFor(base));
		expect(cacheKeyFor({ ...base, maxTokens: 512 })).not.toBe(cacheKeyFor(base));
	});

	it("serialises objects with sorted keys", () => {
		expect(canonicalJson({ b: 1, a: [true, null, "x"] })).toBe('{"a":[true,null,"x"],"b":1}');
	});
});

describe("memory response cache", () => {
	it("expires entries after the TTL", async () => {
		const clock = createVirtualClock(0, { autoAdvance: false });
		const cache = createMemoryResponseCache({ ttlMs: 60_000, maxEntries: 10 }, clock);
		cache.set("k", entry(0));
		await clock.advanceBy(59_999);
		expect(cache.get("k")?.text).toBe("Dua hari kerja.");
		await clock.advanceBy(1);
		expect(cache.get("k")).toBeUndefined();
		expect(cache.size()).toBe(0);
	});

	it("evicts the least recently used entry when full", () => {
		const cache = createMemoryResponseCache({ ttlMs: 60_000, maxEntries: 2 }, createVirtualClock(0));
		cache.set("a", entry(0));
		cache.set("b", entry(0));
		cache.get("a");
		cache.set("c", entry(0));
		expect(cache.get("b")).toBeUndefined();
		expect(cache.get("a")).toBeDefined();
		expect(cache.get("c")).toBeDefined();
	});
});
