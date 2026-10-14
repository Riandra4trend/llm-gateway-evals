import {
	CHAT_ROLE,
	ERROR_CODE,
	HEADER,
	KEY_STATUS,
	mapPresent,
	OPENAI_OBJECT,
	PII_MODE,
	STREAM_DONE,
	type TChatCompletionChunk,
	type TChatCompletionResponse,
} from "@lge/contracts";
import { A } from "@mobily/ts-belt";
import { describe, expect, it } from "vitest";
import { createTestGateway, readSse } from "../testing";

const NIK = "3171014501900007";
const PHONE = "0812-0000-1234";
const question = {
	model: "chat-default",
	messages: [
		{ role: CHAT_ROLE.SYSTEM, content: "Anda asisten layanan pelanggan yang sopan." },
		{
			role: CHAT_ROLE.USER,
			content: `Tolong cek klaim saya, NIK ${NIK}, nomor ${PHONE}, untuk pengiriman paket ke Medan.`,
		},
	],
};

const textOf = (chunks: ReadonlyArray<string>): string =>
	A.join(
		mapPresent(chunks, (data) =>
			data === STREAM_DONE
				? null
				: ((JSON.parse(data) as TChatCompletionChunk).choices[0]?.delta.content ?? null),
		),
		"",
	);

describe("POST /v1/chat/completions", () => {
	it("answers in the OpenAI shape with gateway headers", async () => {
		const gateway = createTestGateway();
		const response = await gateway.chat(await gateway.createKey(), question);
		const body = (await response.json()) as TChatCompletionResponse;
		expect(response.status).toBe(200);
		expect(body.object).toBe(OPENAI_OBJECT.COMPLETION);
		expect(body.choices[0]?.message.content.length).toBeGreaterThan(40);
		expect(body.usage.total_tokens).toBe(body.usage.prompt_tokens + body.usage.completion_tokens);
		expect(response.headers.get(HEADER.REQUEST_ID)).toMatch(/^req_/);
		expect(response.headers.get(HEADER.GATEWAY_PROVIDER)).toBe("openai-sim");
		expect(Number(response.headers.get(HEADER.GATEWAY_COST))).toBeGreaterThan(0);
		expect(response.headers.get(HEADER.GATEWAY_PII)).toBe("nik=1,phone=1");
	});

	it("sends placeholders upstream, restores them for the caller and stores only placeholders", async () => {
		const gateway = createTestGateway();
		const response = await gateway.chat(await gateway.createKey({ piiMode: PII_MODE.TOKENISE }), question);
		const answer = ((await response.json()) as TChatCompletionResponse).choices[0]?.message.content ?? "";
		const upstream = JSON.stringify(gateway.simulator.requests);
		expect(upstream).toContain("[NIK_1]");
		expect(upstream).not.toContain(NIK);
		expect(upstream).not.toContain("0000-1234");
		expect(answer).toContain(NIK);
		const stored = JSON.stringify(gateway.services.db.prepare("SELECT * FROM requests").all());
		expect(stored).toContain("[NIK_1]");
		expect(stored).not.toContain(NIK);
	});

	it("streams server-sent events with a role chunk, restored deltas, a finish chunk, usage and DONE", async () => {
		const gateway = createTestGateway();
		const secret = await gateway.createKey();
		const plain = (await (await gateway.chat(secret, question)).json()) as TChatCompletionResponse;
		const response = await gateway.chat(secret, {
			...question,
			stream: true,
			stream_options: { include_usage: true },
		});
		expect(response.headers.get(HEADER.CONTENT_TYPE)).toContain("text/event-stream");
		const chunks = await readSse(response);
		const parsed = A.map(
			A.filter(chunks, (data) => data !== STREAM_DONE),
			(data) => JSON.parse(data) as TChatCompletionChunk,
		);
		expect(A.last(chunks)).toBe(STREAM_DONE);
		expect(parsed[0]?.choices[0]?.delta.role).toBe(CHAT_ROLE.ASSISTANT);
		expect(A.some(parsed, (chunk) => chunk.choices[0]?.finish_reason === "stop")).toBe(true);
		expect(A.last(parsed)?.usage?.completion_tokens).toBeGreaterThan(0);
		expect(textOf(chunks)).toBe(plain.choices[0]?.message.content);
		expect(textOf(chunks)).toContain(NIK);
	});

	it("rejects missing and revoked keys with the error envelope", async () => {
		const gateway = createTestGateway();
		const missing = await gateway.chat("lge_not-a-real-key", question);
		expect(missing.status).toBe(401);
		const envelope = (await missing.json()) as { error: { code: string; request_id: string } };
		expect(envelope.error.code).toBe(ERROR_CODE.INVALID_API_KEY);
		expect(envelope.error.request_id).toBe(missing.headers.get(HEADER.REQUEST_ID));
		const secret = await gateway.createKey();
		const id = A.head(gateway.services.keyRepo.list())?.id ?? "";
		await gateway.admin(`/admin/keys/${id}/revoke`, { method: "POST" });
		expect(gateway.services.keyRepo.findById(id)?.status).toBe(KEY_STATUS.REVOKED);
		expect((await gateway.chat(secret, question)).status).toBe(403);
	});

	it("validates the body field by field and refuses tool calling explicitly", async () => {
		const gateway = createTestGateway();
		const secret = await gateway.createKey();
		const invalid = await gateway.chat(secret, { model: "chat-default", messages: [], temperature: 5 });
		expect(invalid.status).toBe(422);
		const details = (
			(await invalid.json()) as { error: { details: ReadonlyArray<{ loc: ReadonlyArray<string> }> } }
		).error.details;
		expect(A.map(details, (issue) => issue.loc[0])).toEqual(
			expect.arrayContaining(["temperature", "messages"]),
		);
		const tools = await gateway.chat(secret, { ...question, tools: [{ type: "function" }] } as never);
		expect(((await tools.json()) as { error: { code: string } }).error.code).toBe(
			ERROR_CODE.UNSUPPORTED_PARAMETER,
		);
	});

	it("enforces allowed models and unknown aliases", async () => {
		const gateway = createTestGateway();
		const secret = await gateway.createKey({ allowedModels: ["chat-economy"] });
		expect((await gateway.chat(secret, question)).status).toBe(403);
		expect((await gateway.chat(secret, { ...question, model: "gpt-unknown" })).status).toBe(404);
	});
});
