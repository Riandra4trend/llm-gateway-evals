import { existsSync } from "node:fs";
import { join, relative } from "node:path";
import { serveStatic } from "@hono/node-server/serve-static";
import { A } from "@mobily/ts-belt";
import type { Hono } from "hono";
import { LOG_EVENT } from "../platform/log-events";
import type { TLogger } from "../platform/logger";
import type { TAppEnv } from "./app-env";

const API_PREFIXES: ReadonlyArray<string> = ["/v1/", "/admin/", "/health", "/metrics"];
const INDEX_FILE = "index.html";
const EVERY_PATH = "*";

export const isApiPath = (path: string): boolean => A.some(API_PREFIXES, (prefix) => path.startsWith(prefix));

export const serveConsole = (app: Hono<TAppEnv>, distDirectory: string, logger: TLogger): void => {
	if (!existsSync(join(distDirectory, INDEX_FILE))) {
		logger.warn(LOG_EVENT.CONSOLE_DIST_MISSING, { dist: distDirectory });
		return;
	}
	const root = relative(process.cwd(), distDirectory);
	const assets = serveStatic<TAppEnv>({ root });
	const index = serveStatic<TAppEnv>({ path: join(root, INDEX_FILE) });
	app.get(EVERY_PATH, async (c, next) => (isApiPath(c.req.path) ? next() : assets(c, next)));
	app.get(EVERY_PATH, async (c, next) => (isApiPath(c.req.path) ? next() : index(c, next)));
};
