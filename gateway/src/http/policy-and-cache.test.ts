import {
	CACHE_DIRECTIVE,
	CACHE_RESULT,
	CHAT_ROLE,
	ERROR_CODE,
	HEADER,
	PII_KIND,
	PII_MODE,
	PROMPT_LABEL,
	RATE_LIMIT_KIND,
	REQUEST_STATUS,
	type TChatCompletionRequestInput,
	type TChatCompletionResponse,
} from "@lge/contracts";
import { A } from "@mobily/ts-belt";
import { describe, expect, it } from "vitest";
import { TICKET_CATEGORY } from "../simulator/responders";
import { createTestGateway, readSse } from "../testing";

type TEnvelope = { error: { code: string; details: Record<string, unknown> } };

const ask = (content: string, model = "chat-default"): TChatCompletionRequestInput => ({
	model,
	messages: [{ role: CHAT_ROLE.USER, content }],
});

const statuses = (gateway: ReturnType<typeof createTestGateway>): ReadonlyArray<string> =>
	A.map(gateway.services.db.prepare("SELECT status FROM requests ORDER BY ts").all(), (row) =>
		String(row.status),
	);

describe("policy at the HTTP boundary", () => {
	it("blocks personal data in block mode before anything leaves the gateway", async () => {
		const gateway = createTestGateway();
		const secret = await gateway.createKey({ piiMode: PII_MODE.BLOCK });
		const response = await gateway.chat(
			secret,
			ask("Kartu kredit saya 4111 1111 1111 1111 ditolak, tolong cek."),
		);
		expect(response.status).toBe(422);
		const body = (await response.json()) as TEnvelope;
		expect(body.error.code).toBe(ERROR_CODE.PII_BLOCKED);
		expect(body.error.details).toEqual({ kinds: { [PII_KIND.CARD]: 1 } });
		expect(gateway.simulator.requests).toHaveLength(0);
		expect(statuses(gateway)).toEqual([REQUEST_STATUS.BLOCKED]);
		const stored = JSON.stringify(gateway.services.db.prepare("SELECT prompt_preview FROM requests").all());
		expect(stored).toContain("[CARD]");
		expect(stored).not.toContain("4111");
	});

	it("answers 429 with Retry-After once the requests-per-minute bucket is empty", async () => {
		const gateway = createTestGateway();
		const secret = await gateway.createKey({ rpmLimit: 2 });
		expect((await gateway.chat(secret, ask("Halo"))).status).toBe(200);
		expect((await gateway.chat(secret, ask("Halo lagi"))).status).toBe(200);
		const limited = await gateway.chat(secret, ask("Halo ketiga"));
		expect(limited.status).toBe(429);
		expect(Number(limited.headers.get(HEADER.RETRY_AFTER))).toBeGreaterThan(0);
		expect(((await limited.json()) as TEnvelope).error.details).toMatchObject({
			limit: RATE_LIMIT_KIND.REQUESTS,
		});
	});

	it("refuses a request that could never fit in the tokens-per-minute limit", async () => {
		const gateway = createTestGateway();
		const secret = await gateway.createKey({ tpmLimit: 300 });
		const response = await gateway.chat(secret, ask("Ringkas laporan ini. ".repeat(40)));
		expect(response.status).toBe(413);
	});

	it("refuses a call whose worst-case cost would pass the monthly Rupiah budget", async () => {
		const gateway = createTestGateway();
		const secret = await gateway.createKey({ monthlyBudgetIdr: 50 });
		const response = await gateway.chat(
			secret,
			ask("Analisis kontrak sewa gudang di Cikarang.", "chat-premium"),
		);
		expect(response.status).toBe(402);
		const details = ((await response.json()) as TEnvelope).error.details;
		expect(details.budget_idr).toBe(50);
		expect(Number(details.requested_idr)).toBeGreaterThan(50);
		expect(statuses(gateway)).toEqual([REQUEST_STATUS.BUDGET_EXCEEDED]);
	});
});

describe("exact-match cache", () => {
	it("serves a repeated deterministic request from the cache at no cost", async () => {
		const gateway = createTestGateway();
		const secret = await gateway.createKey();
		const request = { ...ask("Berapa ongkos kirim Jakarta ke Medan?"), temperature: 0 };
		const first = await gateway.chat(secret, request);
		const second = await gateway.chat(secret, request);
		expect(first.headers.get(HEADER.GATEWAY_CACHE)).toBe(CACHE_RESULT.MISS);
		expect(second.headers.get(HEADER.GATEWAY_CACHE)).toBe(CACHE_RESULT.HIT);
		expect(((await second.json()) as TChatCompletionResponse).choices[0]?.message.content).toBe(
			((await first.json()) as TChatCompletionResponse).choices[0]?.message.content,
		);
		expect(gateway.simulator.requests).toHaveLength(1);
		expect(statuses(gateway)).toEqual([REQUEST_STATUS.OK, REQUEST_STATUS.CACHED]);
	});

	it("restores a cached answer with the new caller's own values and replays it as a stream", async () => {
		const gateway = createTestGateway();
		const secret = await gateway.createKey();
		await gateway.chat(secret, {
			...ask("Cek klaim NIK 3171014501900007 untuk paket ke Medan"),
			temperature: 0,
		});
		const replay = await gateway.chat(secret, {
			...ask("Cek klaim NIK 3273012006850002 untuk paket ke Medan"),
			temperature: 0,
			stream: true,
		});
		const text = A.join(await readSse(replay), "");
		expect(replay.headers.get(HEADER.GATEWAY_CACHE)).toBe(CACHE_RESULT.HIT);
		expect(text).toContain("3273012006850002");
		expect(text).not.toContain("3171014501900007");
		expect(gateway.simulator.requests).toHaveLength(1);
	});

	it("bypasses the cache when the caller asks for no-store", async () => {
		const gateway = createTestGateway();
		const secret = await gateway.createKey();
		const request = { ...ask("Jam operasional gudang Surabaya?"), temperature: 0 };
		await gateway.chat(secret, request);
		const fresh = await gateway.chat(secret, request, { [HEADER.CACHE_CONTROL]: CACHE_DIRECTIVE.NO_STORE });
		expect(fresh.headers.get(HEADER.GATEWAY_CACHE)).toBe(CACHE_RESULT.BYPASS);
		expect(gateway.simulator.requests).toHaveLength(2);
	});
});

describe("prompt references", () => {
	it("renders the labelled prompt version into the upstream request", async () => {
		const gateway = createTestGateway();
		const secret = await gateway.createKey();
		await gateway.admin("/admin/prompts/ticket-triage/versions", {
			method: "POST",
			body: JSON.stringify({
				messages: [
					{ role: CHAT_ROLE.SYSTEM, content: "[task:ticket-triage] Balas hanya dengan JSON." },
					{ role: CHAT_ROLE.USER, content: "{{ticket}}" },
				],
				note: "JSON only",
			}),
		});
		await gateway.admin("/admin/prompts/ticket-triage/labels", {
			method: "POST",
			body: JSON.stringify({ label: PROMPT_LABEL.PRODUCTION, version: 1 }),
		});
		const response = await gateway.chat(secret, {
			model: "chat-default",
			prompt: {
				name: "ticket-triage",
				label: PROMPT_LABEL.PRODUCTION,
				variables: { ticket: "Paket belum sampai" },
			},
		});
		const answer = ((await response.json()) as TChatCompletionResponse).choices[0]?.message.content ?? "";
		expect(JSON.parse(answer)).toMatchObject({ category: TICKET_CATEGORY.DELIVERY });
		expect(gateway.simulator.requests[0]?.turns[1]?.content).toBe("Paket belum sampai");
		const missing = await gateway.chat(secret, { model: "chat-default", prompt: { name: "ticket-triage" } });
		expect(((await missing.json()) as TEnvelope).error.code).toBe(ERROR_CODE.PROMPT_VARIABLE_MISSING);
	});
});
