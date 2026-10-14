import { defineConfig } from "@playwright/test";
import { E2E } from "./tests/support";

const BROWSER_CHANNEL = process.env.PLAYWRIGHT_CHANNEL === "bundled" ? undefined : "chrome";

export default defineConfig({
	testDir: "./tests",
	fullyParallel: false,
	workers: 1,
	retries: 0,
	timeout: 90_000,
	reporter: [["list"]],
	use: {
		baseURL: E2E.BASE_URL,
		channel: BROWSER_CHANNEL,
		viewport: { width: 1440, height: 900 },
		deviceScaleFactor: 1,
		locale: "en-GB",
		timezoneId: "Asia/Jakarta",
	},
	projects: [
		{ name: "smoke", testMatch: /smoke\.spec\.ts/ },
		{ name: "screenshots", testMatch: /screenshots\.spec\.ts/ },
	],
	webServer: {
		command: "npm run seed && npm run start",
		cwd: "..",
		url: `${E2E.BASE_URL}/health`,
		timeout: 240_000,
		reuseExistingServer: false,
		stdout: "ignore",
		stderr: "pipe",
		env: {
			PORT: String(E2E.PORT),
			DATABASE_PATH: E2E.DATABASE_PATH,
			ADMIN_TOKEN: E2E.ADMIN_TOKEN,
			UPSTREAM_MODE: "simulator",
			LOG_LEVEL: "warn",
		},
	},
});
