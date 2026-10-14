import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
	API_PATH,
	HEADER,
	MEDIA_TYPE,
	mapPresent,
	PII_MODE,
	type TChatCompletionRequestInput,
	type TKeyCreated,
	type TKeyCreateInput,
	UPSTREAM_MODE,
} from "@lge/contracts";
import { A } from "@mobily/ts-belt";
import { createGateway, type TGateway } from "../bootstrap/create-gateway";
import { loadGatewayConfig, type TGatewayConfig } from "../bootstrap/gateway-config";
import { createLogger, LOG_LEVEL } from "../platform/logger";
import { MEMORY_DATABASE, openDatabase } from "../platform/sqlite";
import { createVirtualClock, type TVirtualClock } from "../platform/virtual-clock";
import type { TProviderAdapter } from "../providers/provider-types";
import { simulatorHosts } from "../simulator/hosts";
import type { TFaultPlan } from "../simulator/sim-latency";
import { createRandom } from "../simulator/sim-random";
import { createSimulator, type TSimulator } from "../simulator/simulator-fetch";

export { simulatorHosts } from "../simulator/hosts";

export const TEST_ADMIN_TOKEN = "test-admin-token-0123456789abcdef";
export const TEST_START = Date.UTC(2026, 9, 14, 2, 0);
export const DEMO_CONFIG_PATH = resolve(dirname(fileURLToPath(import.meta.url)), "../../config/gateway.json");
const JSON_HEADERS = { [HEADER.CONTENT_TYPE]: MEDIA_TYPE.JSON };
const BEARER = "Bearer ";

export const loadDemoConfig = (): TGatewayConfig => loadGatewayConfig(DEMO_CONFIG_PATH);

export type TTestGatewayOptions = {
	clock?: TVirtualClock;
	config?: TGatewayConfig;
	adapters?: (clock: TVirtualClock) => ReadonlyArray<TProviderAdapter>;
	faults?: TFaultPlan;
};

export type TTestGateway = TGateway & {
	clock: TVirtualClock;
	simulator: TSimulator;
	createKey: (overrides?: Partial<TKeyCreateInput>) => Promise<string>;
	chat: (
		secret: string,
		body: TChatCompletionRequestInput,
		headers?: Record<string, string>,
	) => Promise<Response>;
	admin: (path: string, init?: RequestInit) => Promise<Response>;
};

export const createTestGateway = (options: TTestGatewayOptions = {}): TTestGateway => {
	const clock = options.clock ?? createVirtualClock(TEST_START);
	const config = options.config ?? loadDemoConfig();
	const simulator = createSimulator({
		clock,
		hosts: simulatorHosts(config),
		faults: options.faults,
		seed: 11,
	});
	const gateway = createGateway({
		config,
		db: openDatabase(MEMORY_DATABASE, clock.now()),
		clock,
		logger: createLogger({ service: "test", version: "test", env: "test", level: LOG_LEVEL.SILENT }),
		fetch: simulator.fetch,
		upstreamMode: UPSTREAM_MODE.SIMULATOR,
		adminToken: TEST_ADMIN_TOKEN,
		env: {},
		random: createRandom(3),
		adapterOverrides: options.adapters?.(clock) ?? [],
	});
	const admin = (path: string, init: RequestInit = {}): Promise<Response> =>
		gateway.fetch(path, {
			...init,
			headers: {
				...JSON_HEADERS,
				[HEADER.AUTHORIZATION]: BEARER + TEST_ADMIN_TOKEN,
				...(init.headers ?? {}),
			},
		});
	const createKey = async (overrides: Partial<TKeyCreateInput> = {}): Promise<string> => {
		const input: TKeyCreateInput = {
			name: `key-${Math.floor(clock.now() % 1_000_000)}-${A.length(gateway.services.keyRepo.list())}`,
			team: "Platform",
			allowedModels: A.map(config.aliases, (alias) => alias.alias),
			rpmLimit: 600,
			tpmLimit: 500_000,
			monthlyBudgetIdr: 1_000_000,
			piiMode: PII_MODE.TOKENISE,
			cacheEnabled: true,
			...overrides,
		};
		const response = await admin(API_PATH.ADMIN_KEYS, { method: "POST", body: JSON.stringify(input) });
		return ((await response.json()) as TKeyCreated).secret;
	};
	const chat = (
		secret: string,
		body: TChatCompletionRequestInput,
		headers: Record<string, string> = {},
	): Promise<Response> =>
		gateway.fetch(API_PATH.CHAT_COMPLETIONS, {
			method: "POST",
			headers: { ...JSON_HEADERS, [HEADER.AUTHORIZATION]: BEARER + secret, ...headers },
			body: JSON.stringify(body),
		});
	return { ...gateway, clock, simulator, createKey, chat, admin };
};

export const readSse = async (response: Response): Promise<ReadonlyArray<string>> =>
	mapPresent((await response.text()).split("\n\n"), (block) => {
		const line = A.find(block.split("\n"), (entry) => entry.startsWith("data: "));
		return line === undefined || line === null ? null : line.slice("data: ".length);
	});
