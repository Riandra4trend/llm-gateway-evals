import { createRequire } from "node:module";
import type * as TBelt from "@mobily/ts-belt";
import type { APIRequestContext, Page } from "@playwright/test";

const BELT_PACKAGE = "@mobily/ts-belt";
const { A } = createRequire(import.meta.url)(BELT_PACKAGE) as typeof TBelt;

const PORT = Number(process.env.E2E_PORT ?? 8791);

export const E2E = {
	PORT,
	BASE_URL: `http://127.0.0.1:${PORT}`,
	DATABASE_PATH: ".data/e2e.sqlite",
	ADMIN_TOKEN: "e2e-admin-token-for-local-tests-only",
	SESSION_KEY: "lge.admin-token",
	THEME_KEY: "lge.theme",
} as const;

export const PATH = {
	HEALTH: "/health",
	METRICS: "/metrics",
	REQUESTS: "/admin/requests",
	EVAL_RUNS: "/admin/evals/runs",
	CHAT: "/v1/chat/completions",
} as const;

export const THEME = {
	LIGHT: "light",
	DARK: "dark",
} as const;

const TRACE_KEY = "cs-chat-assistant";
const GATE_DATASET = "ticket-triage";
const PASS = "pass";

export const adminHeaders = (): Record<string, string> => ({ authorization: `Bearer ${E2E.ADMIN_TOKEN}` });

export const signInDirectly = async (page: Page, theme: string): Promise<void> => {
	await page.addInitScript(
		([sessionKey, token, themeKey, value]) => {
			window.sessionStorage.setItem(sessionKey, token);
			window.localStorage.setItem(themeKey, value);
		},
		[E2E.SESSION_KEY, E2E.ADMIN_TOKEN, E2E.THEME_KEY, theme] as const,
	);
};

type TRequestRow = {
	id: string;
	attempts: number;
	status: string;
	stream: boolean;
	piiCounts: Record<string, number>;
	keyName: string;
};

type TRunRow = {
	id: string;
	verdict: string;
	dataset: { name: string };
	candidate: { model: string };
	baseline: { model: string };
};

export const pickTracedRequest = async (request: APIRequestContext): Promise<string> => {
	const response = await request.get(`${PATH.REQUESTS}?pii=any&status=ok&limit=200`, {
		headers: adminHeaders(),
	});
	const body = (await response.json()) as { items: ReadonlyArray<TRequestRow> };
	const withFallback = A.filter(body.items, (row) => row.attempts > 1 && row.keyName === TRACE_KEY);
	const chosen = A.find(withFallback, (row) => row.stream) ?? A.head(withFallback) ?? A.head(body.items);
	if (chosen === undefined || chosen === null) {
		throw new Error("The seeded database has no request with personal data");
	}
	return chosen.id;
};

export const pickPromptRun = async (request: APIRequestContext): Promise<string> => {
	const response = await request.get(PATH.EVAL_RUNS, { headers: adminHeaders() });
	const body = (await response.json()) as { items: ReadonlyArray<TRunRow> };
	const run =
		A.find(
			body.items,
			(item) =>
				item.dataset.name === GATE_DATASET &&
				item.verdict === PASS &&
				item.baseline.model === item.candidate.model,
		) ?? A.head(body.items);
	if (run === undefined || run === null) {
		throw new Error("The seeded database has no evaluation runs");
	}
	return run.id;
};
