#!/usr/bin/env node
// Creates .env from .env.example with a fresh random ADMIN_TOKEN.
// An existing .env is never overwritten, and nothing secret is printed.
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";

const ROOT = new URL("..", import.meta.url);
const EXAMPLE = new URL(".env.example", ROOT);
const TARGET = new URL(".env", ROOT);
const TOKEN_PLACEHOLDER = "ADMIN_TOKEN=replace-with-a-long-random-token";

if (existsSync(TARGET)) {
	console.log(".env already exists, leaving it untouched");
	process.exit(0);
}

const token = randomBytes(32).toString("base64url");
const content = readFileSync(EXAMPLE, "utf8").replace(TOKEN_PLACEHOLDER, `ADMIN_TOKEN=${token}`);
writeFileSync(TARGET, content, { mode: 0o600 });
console.log("Wrote .env with a new random ADMIN_TOKEN (open the file to copy it into the console sign-in)");
