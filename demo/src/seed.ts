import { randomBytes } from "node:crypto";
import { rmSync } from "node:fs";
import { resolve } from "node:path";
import {
	API_PATH,
	HEADER,
	MEDIA_TYPE,
	MS_PER_DAY,
	MS_PER_MINUTE,
	pathWith,
	UPSTREAM_MODE,
	wibDayStart,
} from "@lge/contracts";
import { createApiKey, DEFAULT_PROMPTS_DIR, loadPromptFiles } from "@lge/evals";
import {
	createGateway,
	createLogger,
	createRandom,
	createSimulator,
	createVirtualClock,
	LOG_EVENT,
	LOG_LEVEL,
	loadGatewayConfig,
	openDatabase,
	simulatorHosts,
	type TLogger,
} from "@lge/gateway";
import { A, D } from "@mobily/ts-belt";
import { match } from "ts-pattern";
import { DEMO_RUNS, runDemoEval } from "./demo-evals";
import { DEMO_KEYS, EVAL_KEY } from "./fixtures/keys";
import { incidentPlan } from "./incidents";
import { ACTION, planChats, planEvalRuns, planPrompts, planRevocations, type TAction } from "./timeline";

export type TSeedOptions = {
	databasePath: string;
	now: number;
	seed: number;
	logger: TLogger;
};

export type TSeedSummary = {
	from: number;
	to: number;
	requests: number;
	byStatus: Readonly<Record<string, number>>;
	keys: number;
	evalRuns: number;
};

const DAYS = 7;
const BASE_URL = "http://gateway.local";
const CONFIG_PATH = "gateway/config/gateway.json";
const DB_SUFFIXES: ReadonlyArray<string> = ["", "-wal", "-shm"];
const WARMUP_MS = 10 * MS_PER_MINUTE;
const PROGRESS_EVERY = 500;
const POST = "POST";
const BEARER = "Bearer ";
const HEX = "hex";

export const runSeed = async (options: TSeedOptions): Promise<TSeedSummary> => {
	const databasePath = resolve(options.databasePath);
	A.forEach(DB_SUFFIXES, (suffix) => rmSync(databasePath + suffix, { force: true }));
	const todayStart = wibDayStart(options.now);
	const start = todayStart - DAYS * MS_PER_DAY;
	const clock = createVirtualClock(start);
	const config = loadGatewayConfig(resolve(CONFIG_PATH));
	const db = openDatabase(databasePath, start);
	const adminToken = randomBytes(24).toString(HEX);
	const gateway = createGateway({
		config,
		db,
		clock,
		logger: createLogger({ service: "seed", version: "", env: "", level: LOG_LEVEL.SILENT }),
		fetch: createSimulator({
			clock,
			hosts: simulatorHosts(config),
			seed: options.seed,
			faults: incidentPlan(todayStart),
		}).fetch,
		upstreamMode: UPSTREAM_MODE.SIMULATOR,
		adminToken,
		env: {},
		random: createRandom(options.seed + 1),
	});
	const adminHeaders = {
		[HEADER.AUTHORIZATION]: BEARER + adminToken,
		[HEADER.CONTENT_TYPE]: MEDIA_TYPE.JSON,
	};
	const adminPost = (path: string, body: unknown): Promise<Response> =>
		gateway.fetch(BASE_URL + path, { method: POST, headers: adminHeaders, body: JSON.stringify(body) });
	const secrets = D.fromPairs(
		await Promise.all(
			A.map(
				DEMO_KEYS,
				async (key): Promise<readonly [string, string]> => [
					key.input.name,
					await createApiKey(gateway.fetch, BASE_URL, adminToken, key.input),
				],
			),
		),
	);
	const random = createRandom(options.seed);
	const actions = A.sortBy(
		A.filter(
			[
				...planChats(todayStart, DAYS, DEMO_KEYS, random),
				...planPrompts(todayStart, loadPromptFiles(resolve(DEFAULT_PROMPTS_DIR))),
				...planRevocations(todayStart, DAYS, DEMO_KEYS),
				...planEvalRuns(todayStart, DEMO_RUNS),
			],
			(action) =>
				action.at >= (action.kind === ACTION.CHAT ? start + WARMUP_MS : start) && action.at < options.now,
		),
		(action) => action.at,
	);
	const drain = async (response: Promise<Response>): Promise<void> => {
		await (await response).text();
	};
	const evalDeps = {
		fetch: gateway.fetch,
		adminToken,
		apiKey: secrets[EVAL_KEY] ?? "",
		clock,
		seed: options.seed,
	};
	const perform = async (action: TAction): Promise<void> => {
		await clock.advanceTo(action.at);
		await match(action)
			.with({ kind: ACTION.CHAT }, (chat) =>
				drain(
					gateway.fetch(BASE_URL + API_PATH.CHAT_COMPLETIONS, {
						method: POST,
						headers: {
							[HEADER.AUTHORIZATION]: BEARER + (secrets[chat.keyName] ?? ""),
							[HEADER.CONTENT_TYPE]: MEDIA_TYPE.JSON,
						},
						body: JSON.stringify(chat.body),
					}),
				),
			)
			.with({ kind: ACTION.PROMPT_VERSION }, (version) =>
				drain(
					adminPost(pathWith(API_PATH.ADMIN_PROMPT_VERSIONS, { name: version.prompt.name }), {
						description: version.prompt.description,
						...A.getUnsafe(version.prompt.versions, version.index),
					}),
				),
			)
			.with({ kind: ACTION.PROMPT_LABEL }, (label) =>
				drain(
					adminPost(pathWith(API_PATH.ADMIN_PROMPT_LABELS, { name: label.name }), {
						label: label.label,
						version: label.version,
					}),
				),
			)
			.with({ kind: ACTION.REVOKE }, (revoke) => {
				const id = gateway.services.keyRepo.findByName(revoke.keyName)?.id ?? "";
				return drain(adminPost(pathWith(API_PATH.ADMIN_KEY_REVOKE, { id }), {}));
			})
			.with({ kind: ACTION.EVAL_RUN }, async (evalRun) => {
				await runDemoEval(evalDeps, evalRun.run);
			})
			.exhaustive();
	};
	await A.reduceWithIndex(actions, Promise.resolve(), async (previous, action, index) => {
		await previous;
		await perform(action);
		if (index % PROGRESS_EVERY === 0) {
			options.logger.info(LOG_EVENT.SEED_PROGRESS, { done: index, total: A.length(actions) });
		}
	});
	await clock.advanceTo(options.now);
	const statuses = gateway.services.db
		.prepare("SELECT status, COUNT(*) AS n FROM requests GROUP BY status")
		.all();
	db.close();
	return {
		from: start,
		to: clock.now(),
		requests: A.reduce(statuses, 0, (sum, row) => sum + Number(row.n)),
		byStatus: D.fromPairs(
			A.map(statuses, (row): readonly [string, number] => [String(row.status), Number(row.n)]),
		),
		keys: A.length(DEMO_KEYS),
		evalRuns: A.length(A.filter(actions, (action) => action.kind === ACTION.EVAL_RUN)),
	};
};
