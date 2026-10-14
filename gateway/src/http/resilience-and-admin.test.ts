import {
	API_PATH,
	ATTEMPT_OUTCOME,
	CHAT_ROLE,
	ERROR_CODE,
	HEADER,
	HEALTH_STATUS,
	PII_MODE,
	REQUEST_STATUS,
	SPAN_STATUS,
	STREAM_DONE,
	type TChatCompletionRequestInput,
	type TOverview,
	type TPiiPreview,
	type TRequestDetail,
	type TRequestPage,
	type TRouting,
	UPSTREAM_MODE,
} from "@lge/contracts";
import { A } from "@mobily/ts-belt";
import { describe, expect, it } from "vitest";
import { SPAN_NAME } from "../observability/span-names";
import { APP_VERSION } from "../platform/version";
import { createFakeProvider, FAKE_STEP, type TFakeStep } from "../providers/fake/fake-provider";
import { createTestGateway, readSse } from "../testing";

const ask: TChatCompletionRequestInput = {
	model: "chat-default",
	messages: [{ role: CHAT_ROLE.USER, content: "Status pengiriman paket ke Bandung?" }],
};
const failing: TFakeStep = { kind: FAKE_STEP.FAIL, outcome: ATTEMPT_OUTCOME.SERVER_ERROR, status: 503 };

const withPrimary = (steps: ReadonlyArray<TFakeStep>): ReturnType<typeof createTestGateway> =>
	createTestGateway({ adapters: (clock) => [createFakeProvider({ id: "openai-sim", clock, steps })] });

describe("fallback over HTTP", () => {
	it("serves the request from the next provider when the first keeps failing", async () => {
		const gateway = withPrimary([failing]);
		const response = await gateway.chat(await gateway.createKey(), ask);
		expect(response.status).toBe(200);
		expect(response.headers.get(HEADER.GATEWAY_PROVIDER)).toBe("anthropic-sim");
		expect(response.headers.get(HEADER.GATEWAY_ATTEMPTS)).toBe("3");
		const row = gateway.services.db.prepare("SELECT fallback, attempts, trace_id FROM requests").get();
		expect(row).toMatchObject({ fallback: 1, attempts: 3 });
		const spans = gateway.services.spans.listByTrace(String(row?.trace_id));
		expect(
			A.map(
				A.filter(spans, (span) => span.name.startsWith(SPAN_NAME.CHAT_PREFIX)),
				(span) => span.status,
			),
		).toEqual([SPAN_STATUS.ERROR, SPAN_STATUS.ERROR, SPAN_STATUS.OK]);
	});

	it("fails over a stream before the first token is sent", async () => {
		const gateway = withPrimary([failing]);
		const response = await gateway.chat(await gateway.createKey(), { ...ask, stream: true });
		expect(response.status).toBe(200);
		expect(response.headers.get(HEADER.GATEWAY_PROVIDER)).toBe("anthropic-sim");
		expect(A.last(await readSse(response))).toBe(STREAM_DONE);
	});

	it("ends a stream that stalls after the first token with an in-band error, never another model", async () => {
		const gateway = withPrimary([{ kind: FAKE_STEP.STALL, afterChunks: 2 }]);
		const response = await gateway.chat(await gateway.createKey(), { ...ask, stream: true });
		const events = await readSse(response);
		const error = A.find(events, (data) => data.includes(ERROR_CODE.STREAM_INTERRUPTED));
		expect(response.headers.get(HEADER.GATEWAY_PROVIDER)).toBe("openai-sim");
		expect(error).toBeDefined();
		expect(A.last(events)).toBe(STREAM_DONE);
		expect(gateway.services.db.prepare("SELECT status FROM requests").get()).toMatchObject({
			status: REQUEST_STATUS.STREAM_ERROR,
		});
		expect(A.length(gateway.simulator.requests)).toBe(0);
	});

	it("returns 503 with every attempt when the whole chain is down", async () => {
		const gateway = createTestGateway({
			adapters: (clock) =>
				A.map(["openai-sim", "anthropic-sim", "gemini-sim"], (id) =>
					createFakeProvider({ id, clock, steps: [failing] }),
				),
		});
		const response = await gateway.chat(await gateway.createKey(), ask);
		const body = (await response.json()) as {
			error: { code: string; details: { attempts: ReadonlyArray<unknown> } };
		};
		expect(response.status).toBe(503);
		expect(body.error.code).toBe(ERROR_CODE.PROVIDERS_UNAVAILABLE);
		expect(A.length(body.error.details.attempts)).toBe(6);
	});
});

describe("health, metrics and admin", () => {
	it("serves version and status at /health and Prometheus text at /metrics", async () => {
		const gateway = createTestGateway();
		await gateway.chat(await gateway.createKey(), ask);
		const health = await gateway.fetch(API_PATH.HEALTH, {});
		expect(await health.json()).toMatchObject({
			status: HEALTH_STATUS.OK,
			version: APP_VERSION,
			upstreamMode: UPSTREAM_MODE.SIMULATOR,
		});
		const metrics = await (await gateway.fetch(API_PATH.METRICS, {})).text();
		expect(metrics).toContain('gateway_requests_total{alias="chat-default",status="ok"} 1');
		expect(metrics).toContain('gateway_provider_attempts_total{outcome="ok",provider="openai-sim"} 1');
		expect(metrics).toContain('gateway_circuit_state{provider="openai-sim"} 0');
	});

	it("guards the admin API with the admin token", async () => {
		const gateway = createTestGateway();
		const denied = await gateway.fetch(API_PATH.ADMIN_KEYS, {});
		expect(denied.status).toBe(401);
		expect(((await denied.json()) as { error: { code: string } }).error.code).toBe(ERROR_CODE.UNAUTHORIZED);
	});

	it("lists requests, shows a request with its trace, and reports overview and routing", async () => {
		const gateway = createTestGateway();
		const secret = await gateway.createKey({ piiMode: PII_MODE.TOKENISE });
		await gateway.chat(secret, {
			...ask,
			messages: [{ role: CHAT_ROLE.USER, content: "Email saya budi@contoh.example" }],
		});
		const page = (await (await gateway.admin(`${API_PATH.ADMIN_REQUESTS}?pii=any`)).json()) as TRequestPage;
		expect(page.total).toBe(1);
		const detail = (await (
			await gateway.admin(`${API_PATH.ADMIN_REQUESTS}/${page.items[0]?.id}`)
		).json()) as TRequestDetail;
		expect(detail.promptPreview).toContain("[EMAIL_1]");
		expect(A.map(detail.spans, (span) => span.name)).toEqual(
			expect.arrayContaining(["POST /v1/chat/completions", "gateway.pii_guard", "chat sim-fast"]),
		);
		const overview = (await (
			await gateway.admin(`${API_PATH.ADMIN_OVERVIEW}?window=24h`)
		).json()) as TOverview;
		expect(overview.kpis.requests).toBe(1);
		expect(A.length(overview.series)).toBe(24);
		const routing = (await (await gateway.admin(API_PATH.ADMIN_ROUTING)).json()) as TRouting;
		expect(A.map(routing.providers, (provider) => provider.id)).toContain("ollama-sim");
		expect(routing.providers[0]?.requests1h).toBe(1);
	});

	it("previews redaction for pasted text without storing it", async () => {
		const gateway = createTestGateway();
		const response = await gateway.admin(API_PATH.ADMIN_PII_PREVIEW, {
			method: "POST",
			body: JSON.stringify({
				text: "NPWP 01.234.567.8-901.000 dan HP 0812-0000-7777",
				mode: PII_MODE.TOKENISE,
			}),
		});
		const preview = (await response.json()) as TPiiPreview;
		expect(preview.output).toBe("NPWP [NPWP_1] dan HP [PHONE_1]");
		expect(A.length(preview.findings)).toBe(2);
		expect(gateway.services.db.prepare("SELECT COUNT(*) AS n FROM requests").get()).toMatchObject({ n: 0 });
	});
});
