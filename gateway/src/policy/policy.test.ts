import { ERROR_CODE, RATE_LIMIT_KIND, rupiahToMicro } from "@lge/contracts";
import { A } from "@mobily/ts-belt";
import { describe, expect, it } from "vitest";
import { isGatewayError } from "../platform/errors";
import { createVirtualClock } from "../platform/virtual-clock";
import { createBudgetLedger, type TReservation } from "./budget-ledger";
import { costMicro, createPriceTable, priceOf, worstCaseMicro } from "./pricing";
import { createMemoryRateLimiter } from "./rate-limiter";
import { estimatePromptTokens, estimateTextTokens } from "./token-estimate";

const OCT_31_2359_WIB = Date.UTC(2026, 9, 31, 16, 59, 0);

describe("memory rate limiter", () => {
	it("allows a full minute of requests, then names the wait until the next one", async () => {
		const clock = createVirtualClock(0, { autoAdvance: false });
		const limiter = createMemoryRateLimiter(clock);
		const limits = { rpm: 60, tpm: 1_000_000 };
		const decisions = await Promise.all(A.makeWithIndex(60, () => limiter.acquire("key", limits, 10)));
		expect(A.every(decisions, (decision) => decision.allowed)).toBe(true);
		const denied = await limiter.acquire("key", limits, 10);
		expect(denied).toEqual({
			allowed: false,
			limit: RATE_LIMIT_KIND.REQUESTS,
			retryAfterMs: 1_000,
			tooLarge: false,
		});
		await clock.advanceBy(1_000);
		expect((await limiter.acquire("key", limits, 10)).allowed).toBe(true);
	});

	it("charges estimated tokens and refunds the unused part after the call", async () => {
		const clock = createVirtualClock(0, { autoAdvance: false });
		const limiter = createMemoryRateLimiter(clock);
		const limits = { rpm: 100, tpm: 1_000 };
		expect((await limiter.acquire("key", limits, 900)).allowed).toBe(true);
		expect(await limiter.acquire("key", limits, 200)).toEqual({
			allowed: false,
			limit: RATE_LIMIT_KIND.TOKENS,
			retryAfterMs: 6_000,
			tooLarge: false,
		});
		await limiter.adjustTokens("key", limits, -500);
		expect((await limiter.acquire("key", limits, 200)).allowed).toBe(true);
	});

	it("rejects a request that could never fit in a minute of tokens", async () => {
		const limiter = createMemoryRateLimiter(createVirtualClock(0));
		const decision = await limiter.acquire("key", { rpm: 10, tpm: 1_000 }, 1_500);
		expect(decision).toMatchObject({ allowed: false, tooLarge: true });
	});
});

describe("token estimate", () => {
	it("over-counts compared with roughly four characters per token", () => {
		const text = "Mohon bantu ringkas keluhan pelanggan tentang keterlambatan paket ke Surabaya.";
		expect(estimateTextTokens(text)).toBeGreaterThan(Math.ceil(text.length / 4));
		expect(estimatePromptTokens([{ content: text }])).toBe(3 + 4 + estimateTextTokens(text));
	});
});

describe("pricing", () => {
	const table = createPriceTable([
		{ providerId: "openai", model: "small", inputIdrPerMTok: 2_500, outputIdrPerMTok: 10_000 },
		{ providerId: "anthropic", model: "large", inputIdrPerMTok: 50_000, outputIdrPerMTok: 250_000 },
	]);

	it("computes integer micro-rupiah costs exactly", () => {
		const price = priceOf(table, "openai", "small");
		expect(costMicro(price, { inputTokens: 1_200, outputTokens: 300 })).toBe(6_000_000);
	});

	it("reserves for the most expensive model in the chain", () => {
		const prices = [priceOf(table, "openai", "small"), priceOf(table, "anthropic", "large")];
		expect(worstCaseMicro(prices, 1_000, 500)).toBe(1_000 * 50_000 + 500 * 250_000);
	});

	it("fails closed when a model has no price", () => {
		expect(() => priceOf(table, "gemini", "unknown")).toThrowError(
			expect.objectContaining({ code: ERROR_CODE.MODEL_NOT_PRICED }),
		);
		try {
			priceOf(table, "gemini", "unknown");
		} catch (error) {
			expect(isGatewayError(error)).toBe(true);
		}
	});
});

describe("budget ledger", () => {
	it("never lets parallel reservations jointly pass the budget", () => {
		const ledger = createBudgetLedger(createVirtualClock(OCT_31_2359_WIB), () => 0);
		const first = ledger.reserve("key", 1_000, rupiahToMicro(600));
		const second = ledger.reserve("key", 1_000, rupiahToMicro(600));
		expect(first.ok).toBe(true);
		expect(second).toMatchObject({ ok: false, reservedMicro: rupiahToMicro(600) });
	});

	it("settles on actual cost, frees the reservation and reports overruns", () => {
		const ledger = createBudgetLedger(createVirtualClock(OCT_31_2359_WIB), () => rupiahToMicro(100));
		const decision = ledger.reserve("key", 1_000, rupiahToMicro(300));
		const reservation = (decision as { reservation: TReservation }).reservation;
		expect(ledger.settle(reservation, rupiahToMicro(120))).toBe(0);
		expect(ledger.usage("key")).toMatchObject({ spentMicro: rupiahToMicro(220), reservedMicro: 0 });
		const next = ledger.reserve("key", 1_000, rupiahToMicro(10));
		expect(ledger.settle((next as { reservation: TReservation }).reservation, rupiahToMicro(15))).toBe(
			rupiahToMicro(5),
		);
	});

	it("starts a new month at midnight WIB", async () => {
		const clock = createVirtualClock(OCT_31_2359_WIB, { autoAdvance: false });
		const ledger = createBudgetLedger(clock, () => 0);
		const decision = ledger.reserve("key", 1_000, rupiahToMicro(900));
		ledger.settle((decision as { reservation: TReservation }).reservation, rupiahToMicro(900));
		expect(ledger.reserve("key", 1_000, rupiahToMicro(200)).ok).toBe(false);
		await clock.advanceBy(60_000);
		expect(ledger.usage("key").monthKey).toBe("2026-11");
		expect(ledger.reserve("key", 1_000, rupiahToMicro(200)).ok).toBe(true);
	});
});
