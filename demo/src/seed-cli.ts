import { APP_VERSION, createLogger, LOG_EVENT, LOG_LEVEL } from "@lge/gateway";
import { runSeed } from "./seed";

const SERVICE = "llm-gateway-demo";
const ENVIRONMENT = "demo";
const DEFAULT_DATABASE = ".data/gateway.sqlite";
const DEFAULT_SEED = 20_261_014;

const logger = createLogger({
	service: SERVICE,
	version: APP_VERSION,
	env: ENVIRONMENT,
	level: LOG_LEVEL.INFO,
});

logger.info(LOG_EVENT.SEED_STARTED, { database: process.env.DATABASE_PATH ?? DEFAULT_DATABASE });
const summary = await runSeed({
	databasePath: process.env.DATABASE_PATH ?? DEFAULT_DATABASE,
	now: Date.now(),
	seed: Number(process.env.DEMO_SEED ?? DEFAULT_SEED),
	logger,
});
logger.info(LOG_EVENT.SEED_FINISHED, { ...summary });
