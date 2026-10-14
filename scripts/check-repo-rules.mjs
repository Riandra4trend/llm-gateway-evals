#!/usr/bin/env node
// Repository rules that Biome cannot express. Run by `npm run lint` and in CI.
// 1. No em dash (U+2014) and no en dash (U+2013) anywhere in tracked text.
// 2. TypeScript files stay at or under 200 lines.
// 3. Arrow functions only: no `function` keyword outside generators.
// 4. Markdown list items do not end with a full stop.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { extname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const SKIP_DIRS = new Set([
	".git",
	"node_modules",
	"dist",
	".data",
	"coverage",
	"test-results",
	"playwright-report",
]);
const BINARY = new Set([".png", ".jpg", ".jpeg", ".gif", ".ico", ".woff", ".woff2", ".sqlite", ".pdf"]);
const MAX_TS_LINES = 200;
const FORBIDDEN_DASHES = [
	{ char: String.fromCharCode(0x2014), name: "em dash (U+2014)" },
	{ char: String.fromCharCode(0x2013), name: "en dash (U+2013)" },
];
const FUNCTION_KEYWORD = /(^|[^\w.$'"`])function(\s*[\w$]*\s*\(|\s+[\w$]+\s*<)/;
const GENERATOR = /function\s*\*/;
const LIST_ITEM = /^(\s*)([-*+]|\d+[.)])\s+/;
const FENCE = /^\s*(```|~~~)/;

const walk = (dir) =>
	readdirSync(dir).flatMap((name) => {
		const path = join(dir, name);
		if (SKIP_DIRS.has(name)) {
			return [];
		}
		return statSync(path).isDirectory() ? walk(path) : [path];
	});

const stripStringsAndComments = (line) =>
	line
		.replace(/\/\/.*$/, "")
		.replace(/"(?:[^"\\]|\\.)*"/g, '""')
		.replace(/'(?:[^'\\]|\\.)*'/g, "''")
		.replace(/`(?:[^`\\]|\\.)*`/g, "``");

const checkDashes = (file, lines) =>
	lines.flatMap((line, index) =>
		FORBIDDEN_DASHES.filter((dash) => line.includes(dash.char)).map(
			(dash) => `${file}:${index + 1}: contains an ${dash.name}`,
		),
	);

const checkTypeScript = (file, lines) => {
	const issues = [];
	const count = lines.at(-1) === "" ? lines.length - 1 : lines.length;
	if (count > MAX_TS_LINES) {
		issues.push(`${file}: ${count} lines, the limit is ${MAX_TS_LINES}`);
	}
	let inBlockComment = false;
	lines.forEach((raw, index) => {
		const line = raw.trim();
		if (inBlockComment || line.startsWith("/*")) {
			inBlockComment = !line.includes("*/");
			return;
		}
		const code = stripStringsAndComments(raw);
		if (FUNCTION_KEYWORD.test(code) && !GENERATOR.test(code)) {
			issues.push(`${file}:${index + 1}: uses the function keyword, write an arrow function`);
		}
	});
	return issues;
};

const checkMarkdown = (file, lines) => {
	const issues = [];
	let inFence = false;
	let item = null;
	const close = () => {
		const text = item?.text.trimEnd() ?? "";
		if (text.endsWith(".") && !text.endsWith("...")) {
			issues.push(`${file}:${item.line}: list item ends with a full stop`);
		}
		item = null;
	};
	lines.forEach((line, index) => {
		if (FENCE.test(line)) {
			close();
			inFence = !inFence;
			return;
		}
		if (inFence) {
			return;
		}
		const start = LIST_ITEM.exec(line);
		if (start !== null) {
			close();
			item = { line: index + 1, text: line.slice(start[0].length), indent: start[1].length };
			return;
		}
		const continues =
			item !== null && line.trim() !== "" && /^\s+/.test(line) && !line.trim().startsWith("|");
		if (continues) {
			item.text = line.trim();
			return;
		}
		close();
	});
	close();
	return issues;
};

const files = walk(ROOT).filter((path) => !BINARY.has(extname(path).toLowerCase()));
const problems = files.flatMap((path) => {
	const file = relative(ROOT, path).split(sep).join("/");
	const lines = readFileSync(path, "utf8").split(/\r?\n/);
	const extension = extname(path);
	return [
		...checkDashes(file, lines),
		...(extension === ".ts" || extension === ".tsx" ? checkTypeScript(file, lines) : []),
		...(extension === ".md" ? checkMarkdown(file, lines) : []),
	];
});

if (problems.length > 0) {
	console.error(`Repository rules: ${problems.length} problem(s)`);
	for (const problem of problems) {
		console.error(`  ${problem}`);
	}
	process.exit(1);
}
console.log(`Repository rules: ${files.length} files checked, no problems`);
