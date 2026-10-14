import { resolve } from "node:path";
import { serve } from "@hono/node-server";
import { UPSTREAM_MODE } from "@lge/contracts";
import { A } from "@mobily/ts-belt";
import { createGateway } from "./bootstrap/create-gateway";
import { PRODUCTION, parseEnv } from "./bootstrap/env";
import { loadGatewayConfig } from "./bootstrap/gateway-config";
import { serveConsole } from "./http/console-static";
import { systemClock } from "./platform/clock";
import { LOG_EVENT } from "./platform/log-events";
import { createLogger, LOG_LEVEL } from "./platform/logger";
import { openDatabase } from "./platform/sqlite";
import { APP_VERSION, SERVICE_NAME } from "./platform/version";
import { simulatorHosts } from "./simulator/hosts";
import { createSimulator } from "./simulator/simulator-fetch";

const SIGNALS = ["SIGINT", "SIGTERM"] as const;

const env = parseEnv(process.env);
const logger = createLogger({
	service: SERVICE_NAME,
	version: APP_VERSION,
	env: env.NODE_ENV,
	level: env.LOG_LEVEL ?? (env.NODE_ENV === PRODUCTION ? LOG_LEVEL.INFO : LOG_LEVEL.DEBUG),
});
const config = loadGatewayConfig(resolve(env.GATEWAY_CONFIG));
const db = openDatabase(resolve(env.DATABASE_PATH), systemClock.now());
const upstream =
	env.UPSTREAM_MODE === UPSTREAM_MODE.SIMULATOR
		? createSimulator({ clock: systemClock, hosts: simulatorHosts(config), seed: env.SIM_SEED }).fetch
		: globalThis.fetch;
const gateway = createGateway({
	config,
	db,
	clock: systemClock,
	logger,
	fetch: upstream,
	upstreamMode: env.UPSTREAM_MODE,
	adminToken: env.ADMIN_TOKEN,
	env: process.env,
});
serveConsole(gateway.app, resolve(env.CONSOLE_DIST), logger);

const server = serve({ fetch: gateway.app.fetch, port: env.PORT, hostname: env.HOST }, (info) => {
	logger.info(LOG_EVENT.SERVER_STARTED, {
		host: env.HOST,
		port: info.port,
		upstream_mode: env.UPSTREAM_MODE,
		aliases: config.aliases.length,
	});
});

const shutdown = (): void => {
	logger.info(LOG_EVENT.SERVER_STOPPING);
	server.close(() => {
		db.close();
		process.exit(0);
	});
};

A.forEach(SIGNALS, (signal) => {
	process.on(signal, shutdown);
});
