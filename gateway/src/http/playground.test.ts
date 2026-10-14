import { API_PATH, HEADER, type TChatCompletionResponse } from "@lge/contracts";
import { A } from "@mobily/ts-belt";
import { describe, expect, it } from "vitest";
import { createTestGateway } from "../testing";
import { PLAYGROUND_KEY } from "./routes/admin-playground-routes";

describe("POST /admin/playground", () => {
	it("sends a test request through the full pipeline under a metered system key", async () => {
		const gateway = createTestGateway();
		const send = (message: string): Promise<Response> =>
			gateway.admin(API_PATH.ADMIN_PLAYGROUND, {
				method: "POST",
				body: JSON.stringify({ alias: "chat-premium", message }),
			});
		const response = await send("Tolong ringkas kebijakan refund, telp saya 0812-0000-2468.");
		const body = (await response.json()) as TChatCompletionResponse;
		expect(response.status).toBe(200);
		expect(response.headers.get(HEADER.GATEWAY_PROVIDER)).toBe("anthropic-sim");
		expect(response.headers.get(HEADER.GATEWAY_PII)).toBe("phone=1");
		expect(body.choices[0]?.message.content).toContain("0812-0000-2468");
		await send("Halo lagi");
		const keys = A.filter(gateway.services.keyRepo.list(), (key) => key.name === PLAYGROUND_KEY.NAME);
		expect(A.length(keys)).toBe(1);
		const rows = gateway.services.db.prepare("SELECT key_id FROM requests").all();
		expect(A.length(rows)).toBe(2);
		expect(JSON.stringify(gateway.simulator.requests)).not.toContain("0812-0000-2468");
	});

	it("still requires the admin token", async () => {
		const gateway = createTestGateway();
		const response = await gateway.fetch(API_PATH.ADMIN_PLAYGROUND, {
			method: "POST",
			body: JSON.stringify({ alias: "chat-default", message: "Halo" }),
		});
		expect(response.status).toBe(401);
	});
});
