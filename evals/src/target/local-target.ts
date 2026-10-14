import { randomBytes } from "node:crypto";
import { resolve } from "node:path";
import { PII_MODE, UPSTREAM_MODE } from "@lge/contracts";
import {
	createGateway,
	createLogger,
	createSimulator,
	createVirtualClock,
	LOG_LEVEL,
	loadGatewayConfig,
	MEMORY_DATABASE,
	openDatabase,
	simulatorHosts,
	type TGateway,
} from "@lge/gateway";
import { A } from "@mobily/ts-belt";
import { createGatewayTarget } from "./gateway-target";
import { createApiKey, loadPromptFiles, seedPrompts } from "./prompt-seed";
import type { TEvalTarget } from "./target-types";

export const LOCAL_BASE_URL = "http://gateway.local";
export const DEFAULT_CONFIG_PATH = "gateway/config/gateway.json";
export const DEFAULT_PROMPTS_DIR = "evals/prompts";

const EVAL_KEY_NAME = "evals-local";
const EVAL_TEAM = "Evaluation";
const GENEROUS_RPM = 100_000;
const GENEROUS_TPM = 50_000_000;
const GENEROUS_BUDGET_IDR = 1_000_000_000;
const HEX = "hex";

export type TLocalTarget = {
	target: TEvalTarget;
	gateway: TGateway;
	close: () => void;
};

export type TLocalTargetOptions = {
	configPath?: string;
	promptsDir?: string;
	judgeModel: string;
	seed: number;
	startMs: number;
};

export const createLocalTarget = async (options: TLocalTargetOptions): Promise<TLocalTarget> => {
	const clock = createVirtualClock(options.startMs);
	const config = loadGatewayConfig(resolve(options.configPath ?? DEFAULT_CONFIG_PATH));
	const adminToken = randomBytes(24).toString(HEX);
	const db = openDatabase(MEMORY_DATABASE, clock.now());
	const gateway = createGateway({
		config,
		db,
		clock,
		logger: createLogger({ service: EVAL_TEAM, version: "", env: "", level: LOG_LEVEL.SILENT }),
		fetch: createSimulator({ clock, hosts: simulatorHosts(config), seed: options.seed }).fetch,
		upstreamMode: UPSTREAM_MODE.SIMULATOR,
		adminToken,
		env: {},
	});
	await seedPrompts(
		gateway.fetch,
		LOCAL_BASE_URL,
		adminToken,
		loadPromptFiles(resolve(options.promptsDir ?? DEFAULT_PROMPTS_DIR)),
	);
	const apiKey = await createApiKey(gateway.fetch, LOCAL_BASE_URL, adminToken, {
		name: EVAL_KEY_NAME,
		team: EVAL_TEAM,
		allowedModels: A.map(config.aliases, (alias) => alias.alias),
		rpmLimit: GENEROUS_RPM,
		tpmLimit: GENEROUS_TPM,
		monthlyBudgetIdr: GENEROUS_BUDGET_IDR,
		piiMode: PII_MODE.TOKENISE,
		cacheEnabled: false,
	});
	return {
		target: createGatewayTarget({
			baseUrl: LOCAL_BASE_URL,
			apiKey,
			fetch: gateway.fetch,
			now: clock.now,
			judgeModel: options.judgeModel,
		}),
		gateway,
		close: (): void => db.close(),
	};
};
