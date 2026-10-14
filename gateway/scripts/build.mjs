import { build } from "esbuild";

await build({
	entryPoints: ["src/server.ts"],
	bundle: true,
	platform: "node",
	format: "esm",
	target: "node24",
	outfile: "dist/server.mjs",
	sourcemap: true,
	banner: {
		js: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);",
	},
	logLevel: "info",
});
