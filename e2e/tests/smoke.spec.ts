import { expect, test } from "@playwright/test";
import { adminHeaders, E2E, PATH, signInDirectly, THEME } from "./support";

const SMOKE_KEY = {
	name: "e2e-smoke-stream",
	team: "Platform",
	allowedModels: ["chat-default"],
	rpmLimit: 60,
	tpmLimit: 100_000,
	monthlyBudgetIdr: 10_000,
	piiMode: "tokenise",
	cacheEnabled: false,
};

test.describe("gateway endpoints", () => {
	test("health names the version and the upstream mode", async ({ request }) => {
		const response = await request.get(PATH.HEALTH);
		expect(response.ok()).toBe(true);
		expect(await response.json()).toMatchObject({
			status: "ok",
			version: "0.1.0",
			upstreamMode: "simulator",
		});
	});

	test("metrics are served as Prometheus text", async ({ request }) => {
		const text = await (await request.get(PATH.METRICS)).text();
		expect(text).toContain("# TYPE gateway_requests_total counter");
	});

	test("a key can stream a chat completion and the phone number never reaches the provider", async ({
		request,
	}) => {
		const created = await request.post("/admin/keys", { headers: adminHeaders(), data: SMOKE_KEY });
		expect(created.status()).toBe(201);
		const { secret } = (await created.json()) as { secret: string };
		const response = await request.post(PATH.CHAT, {
			headers: { authorization: `Bearer ${secret}` },
			data: {
				model: "chat-default",
				stream: true,
				messages: [{ role: "user", content: "Tolong hubungi saya di 0812-0000-4321 soal pesanan." }],
			},
		});
		expect(response.ok()).toBe(true);
		const body = await response.text();
		expect(body).toContain("data: ");
		expect(body.trim().endsWith("data: [DONE]")).toBe(true);
		const log = await request.get(`${PATH.REQUESTS}?q=${SMOKE_KEY.name}`, { headers: adminHeaders() });
		const { items } = (await log.json()) as { items: ReadonlyArray<{ id: string }> };
		const detail = await request.get(`${PATH.REQUESTS}/${items[0]?.id ?? ""}`, { headers: adminHeaders() });
		const { promptPreview } = (await detail.json()) as { promptPreview: string };
		expect(promptPreview).toContain("[PHONE_1]");
		expect(promptPreview).not.toContain("0812-0000-4321");
	});
});

test.describe("operator console", () => {
	test("signs in with the admin token and lands on the overview", async ({ page }) => {
		await page.goto("/sign-in");
		await page.getByLabel("Admin token").fill(E2E.ADMIN_TOKEN);
		await page.getByRole("button", { name: "Sign in" }).click();
		await expect(page.getByRole("heading", { name: "Overview" })).toBeVisible();
		await expect(page.getByRole("heading", { name: "Traffic" })).toBeVisible();
	});

	test("refuses a wrong admin token", async ({ page }) => {
		await page.goto("/sign-in");
		await page.getByLabel("Admin token").fill("not-the-admin-token-at-all");
		await page.getByRole("button", { name: "Sign in" }).click();
		await expect(page.getByRole("alert")).toContainText("rejected");
	});

	test("opens a request from the log with the keyboard and closes it with Escape", async ({ page }) => {
		await signInDirectly(page, THEME.LIGHT);
		await page.goto("/requests");
		await page.getByRole("table", { name: "Requests" }).focus();
		await page.keyboard.press("j");
		await page.keyboard.press("Enter");
		const drawer = page.getByRole("dialog", { name: "Request detail" });
		await expect(drawer).toBeVisible();
		await expect(drawer.getByRole("heading", { name: "Trace" })).toBeVisible();
		await page.keyboard.press("Escape");
		await expect(drawer).toBeHidden();
	});

	test("creates a key and shows its secret once", async ({ page }) => {
		await signInDirectly(page, THEME.LIGHT);
		await page.goto("/keys");
		await page.getByRole("button", { name: "Create key" }).click();
		const dialog = page.getByRole("dialog", { name: "Create an API key" });
		await dialog.getByLabel("Name").fill("e2e-console-key");
		await dialog.getByLabel("Team").fill("Platform");
		await dialog.getByRole("button", { name: "Create key" }).click();
		await expect(page.getByRole("dialog", { name: "Copy the new key now" }).locator("code")).toContainText(
			"lge_",
		);
	});

	test("the PII guard preview finds the Indonesian identifiers in the sample", async ({ page }) => {
		await signInDirectly(page, THEME.LIGHT);
		await page.goto("/guard");
		const findings = page.getByRole("table", { name: "Findings" });
		await expect(findings).toContainText("NIK");
		await expect(findings).toContainText("NPWP");
		await expect(page.locator("mark", { hasText: "[NIK_1]" })).toBeVisible();
	});

	test("an evaluation run shows the gate decision", async ({ page }) => {
		await signInDirectly(page, THEME.LIGHT);
		await page.goto("/evals");
		await page.getByRole("table", { name: "Evaluations" }).getByRole("row").nth(1).click();
		await expect(page.getByText("Gate decision")).toBeVisible();
		await expect(page.getByRole("table", { name: "Cases" })).toBeVisible();
	});

	test("the routing test request runs through the whole pipeline", async ({ page }) => {
		await signInDirectly(page, THEME.LIGHT);
		await page.goto("/routing");
		await page.getByRole("button", { name: "Send test request" }).click();
		await expect(page.getByText(/^Served by /)).toBeVisible({ timeout: 30_000 });
	});
});
