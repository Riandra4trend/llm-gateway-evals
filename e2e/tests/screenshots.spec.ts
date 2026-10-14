import { fileURLToPath } from "node:url";
import { expect, type Page, test } from "@playwright/test";
import { pickPromptRun, pickTracedRequest, signInDirectly, THEME } from "./support";

const shot = (name: string): string =>
	fileURLToPath(new URL(`../../docs/screenshots/${name}`, import.meta.url));

const settle = async (page: Page): Promise<void> => {
	await page.waitForLoadState("networkidle");
	await page.mouse.move(0, 0);
	await page.waitForTimeout(400);
};

test.describe.configure({ mode: "serial" });

test("overview with traffic, latency, spend and provider health", async ({ page }) => {
	await signInDirectly(page, THEME.LIGHT);
	await page.goto("/");
	await expect(page.getByRole("heading", { name: "Traffic" })).toBeVisible();
	await settle(page);
	await page.screenshot({ path: shot("01-overview-traffic.png") });
});

test("request detail with trace, failover and redaction preview", async ({ page, request }) => {
	const id = await pickTracedRequest(request);
	await signInDirectly(page, THEME.LIGHT);
	await page.goto(`/requests?request=${id}`);
	await expect(
		page.getByRole("dialog", { name: "Request detail" }).getByRole("heading", { name: "Trace" }),
	).toBeVisible();
	await settle(page);
	await page.screenshot({ path: shot("02-request-trace-redaction.png") });
});

test("keys with limits, guard modes and Rupiah budgets", async ({ page }) => {
	await signInDirectly(page, THEME.LIGHT);
	await page.goto("/keys");
	await expect(page.getByRole("table", { name: "Keys and budgets" })).toBeVisible();
	await settle(page);
	await page.screenshot({ path: shot("03-keys-budgets.png") });
});

test("evaluation gate with confidence intervals and an output comparison", async ({ page, request }) => {
	const id = await pickPromptRun(request);
	await signInDirectly(page, THEME.LIGHT);
	await page.goto(`/evals/${id}`);
	await page.getByRole("button", { name: "Compare outputs" }).first().click();
	await expect(page.getByText("Candidate output")).toBeVisible();
	await settle(page);
	await page.screenshot({ path: shot("04-eval-gate-comparison.png") });
});

test("routing in the dark theme after a test request", async ({ page }) => {
	await signInDirectly(page, THEME.DARK);
	await page.goto("/routing");
	await page.getByRole("button", { name: "Send test request" }).click();
	await expect(page.getByText(/^Served by /)).toBeVisible({ timeout: 30_000 });
	await settle(page);
	await page.screenshot({ path: shot("05-routing-test-request-dark.png") });
});
