import { build } from "esbuild";

await build({
	entryPoints: ["src/cli.ts"],
	bundle: true,
	platform: "node",
	format: "esm",
	target: "node24",
	outfile: "dist/cli.mjs",
	sourcemap: true,
	banner: {
		js: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);",
	},
	logLevel: "info",
});
