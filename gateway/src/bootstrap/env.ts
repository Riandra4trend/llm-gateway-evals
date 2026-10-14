import { UPSTREAM_MODE } from "@lge/contracts";
import { z } from "zod";
import { LOG_LEVEL } from "../platform/logger";

export const ENV_DEFAULT = {
	PORT: 8787,
	HOST: "127.0.0.1",
	DATABASE_PATH: ".data/gateway.sqlite",
	GATEWAY_CONFIG: "gateway/config/gateway.json",
	CONSOLE_DIST: "console/dist",
	NODE_ENV: "development",
	SIM_SEED: 7,
} as const;

export const PRODUCTION = "production";

const envSchema = z.object({
	PORT: z.coerce.number().int().min(1).max(65_535).default(ENV_DEFAULT.PORT),
	HOST: z.string().min(1).default(ENV_DEFAULT.HOST),
	DATABASE_PATH: z.string().min(1).default(ENV_DEFAULT.DATABASE_PATH),
	GATEWAY_CONFIG: z.string().min(1).default(ENV_DEFAULT.GATEWAY_CONFIG),
	CONSOLE_DIST: z.string().min(1).default(ENV_DEFAULT.CONSOLE_DIST),
	ADMIN_TOKEN: z.string().min(16),
	UPSTREAM_MODE: z.enum(UPSTREAM_MODE).default(UPSTREAM_MODE.SIMULATOR),
	LOG_LEVEL: z.enum(LOG_LEVEL).optional(),
	NODE_ENV: z.string().default(ENV_DEFAULT.NODE_ENV),
	SIM_SEED: z.coerce.number().int().default(ENV_DEFAULT.SIM_SEED),
});
export type TEnv = z.infer<typeof envSchema>;

export const parseEnv = (source: Readonly<Record<string, string | undefined>>): TEnv =>
	envSchema.parse(source);
