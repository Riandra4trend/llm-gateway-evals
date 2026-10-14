import { defineConfig } from "vitest/config";

const SERVER_PACKAGES = "{contracts,gateway,evals,demo}";

export default defineConfig({
	test: {
		projects: [
			{
				test: {
					name: "server",
					environment: "node",
					include: [`${SERVER_PACKAGES}/src/**/*.test.ts`],
					testTimeout: 30_000,
					hookTimeout: 60_000,
				},
			},
			"./console/vite.config.ts",
		],
	},
});
