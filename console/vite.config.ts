import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

const root = resolve(import.meta.dirname, "..");
const version: string = JSON.parse(readFileSync(resolve(root, "package.json"), "utf8")).version;
const GATEWAY_TARGET = process.env.GATEWAY_URL ?? "http://127.0.0.1:8787";

export default defineConfig({
	plugins: [react(), tailwindcss()],
	define: {
		__APP_VERSION__: JSON.stringify(version),
	},
	server: {
		port: 5173,
		proxy: {
			"/admin": GATEWAY_TARGET,
			"/v1": GATEWAY_TARGET,
			"/health": GATEWAY_TARGET,
			"/metrics": GATEWAY_TARGET,
		},
	},
	build: {
		outDir: "dist",
		emptyOutDir: true,
		chunkSizeWarningLimit: 900,
	},
	test: {
		name: "console",
		environment: "jsdom",
		include: ["src/**/*.test.{ts,tsx}"],
		css: false,
	},
});
