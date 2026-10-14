import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { API_PATH, GATE_VERDICT, HEADER, MEDIA_TYPE, type TEvalReport } from "@lge/contracts";
import { A } from "@mobily/ts-belt";
import { ZodError } from "zod";
import { loadDataset } from "../dataset";
import { EEvalInput, EVAL_ISSUE } from "../eval-errors";
import { evaluate } from "../evaluate";
import { CLI_MESSAGE } from "../messages/cli/message";
import { fillMessage } from "../messages/grades/message";
import { loadSuite, suitePathFor, type TSuite } from "../suite";
import { createGatewayTarget } from "../target/gateway-target";
import { createLocalTarget } from "../target/local-target";
import type { TEvalTarget } from "../target/target-types";
import { CLI_COMMAND, parseCliArgs, type TCliArgs } from "./args";
import { formatReport } from "./format";

export const EXIT_CODE = { PASS: 0, FAIL: 1, CANNOT_EVALUATE: 2 } as const;
export const ENV_KEY = { API_KEY: "GATEWAY_API_KEY", ADMIN_TOKEN: "ADMIN_TOKEN" } as const;
const GATEWAY_FLAG = "gateway";
const POST = "POST";
const BEARER = "Bearer ";

export type TCliIo = {
	out: (line: string) => void;
	err: (line: string) => void;
	env: Readonly<Record<string, string | undefined>>;
	now: () => number;
	fetch: (url: string, init: RequestInit) => Promise<Response>;
};

type TConnection = {
	target: TEvalTarget;
	close: () => void;
	publish: (report: TEvalReport) => Promise<string>;
};

const required = (value: string | undefined, name: string): string => {
	if (value === undefined || value === "") {
		throw new EEvalInput(EVAL_ISSUE.MISSING_ARGUMENT, { name });
	}
	return value;
};

const connect = async (args: TCliArgs, suite: TSuite, io: TCliIo): Promise<TConnection> => {
	if (args.gateway === undefined) {
		const local = await createLocalTarget({
			judgeModel: suite.judgeModel,
			seed: args.seed,
			startMs: io.now(),
			configPath: args.config,
			promptsDir: args.prompts,
		});
		const publish = async (): Promise<string> => {
			throw new EEvalInput(EVAL_ISSUE.MISSING_ARGUMENT, { name: GATEWAY_FLAG });
		};
		return { target: local.target, close: local.close, publish };
	}
	const baseUrl = args.gateway;
	const target = createGatewayTarget({
		baseUrl,
		apiKey: required(io.env[ENV_KEY.API_KEY], ENV_KEY.API_KEY),
		fetch: io.fetch,
		now: io.now,
		judgeModel: suite.judgeModel,
	});
	const publish = async (report: TEvalReport): Promise<string> => {
		const response = await io.fetch(baseUrl + API_PATH.ADMIN_EVAL_RUNS, {
			method: POST,
			headers: {
				[HEADER.AUTHORIZATION]: BEARER + required(io.env[ENV_KEY.ADMIN_TOKEN], ENV_KEY.ADMIN_TOKEN),
				[HEADER.CONTENT_TYPE]: MEDIA_TYPE.JSON,
			},
			body: JSON.stringify(report),
		});
		if (!response.ok) {
			throw new EEvalInput(EVAL_ISSUE.GATEWAY_REFUSED, { status: response.status });
		}
		return report.id;
	};
	return { target, close: (): void => undefined, publish };
};

const describeInputError = (error: unknown): string =>
	error instanceof EEvalInput
		? fillMessage(CLI_MESSAGE.INPUT_ERROR, { issue: error.issue, details: JSON.stringify(error.details) })
		: fillMessage(CLI_MESSAGE.INPUT_ERROR, {
				issue: (error as Error).name,
				details: (error as Error).message,
			});

const isInputError = (error: unknown): boolean =>
	error instanceof EEvalInput ||
	error instanceof ZodError ||
	error instanceof TypeError ||
	(error as NodeJS.ErrnoException)?.code !== undefined;

export const runCli = async (argv: ReadonlyArray<string>, io: TCliIo): Promise<number> => {
	try {
		const args = parseCliArgs(argv);
		const suite = loadSuite(resolve(suitePathFor(args.dataset)));
		const dataset = loadDataset(suite.name, resolve(args.dataset));
		const connection = await connect(args, suite, io);
		try {
			const report = await evaluate({
				target: connection.target,
				suite,
				dataset,
				baseline: { reference: args.baseline, model: args.baselineModel },
				candidate: { reference: args.candidate, model: args.candidateModel },
				margin: args.margin,
				samples: args.samples,
				resamples: args.resamples,
				confidence: args.confidence,
				seed: args.seed,
				now: io.now,
			});
			A.forEach(formatReport(args.command, report, suite, args.samples), io.out);
			if (args.out !== undefined) {
				mkdirSync(dirname(resolve(args.out)), { recursive: true });
				writeFileSync(resolve(args.out), JSON.stringify(report, null, "\t"));
				io.out(fillMessage(CLI_MESSAGE.REPORT_WRITTEN, { path: args.out }));
			}
			if (args.publish) {
				io.out(fillMessage(CLI_MESSAGE.PUBLISHED, { id: await connection.publish(report) }));
			}
			return args.command === CLI_COMMAND.GATE && report.verdict === GATE_VERDICT.FAIL
				? EXIT_CODE.FAIL
				: EXIT_CODE.PASS;
		} finally {
			connection.close();
		}
	} catch (error) {
		if (!isInputError(error)) {
			throw error;
		}
		io.err(describeInputError(error));
		io.err(CLI_MESSAGE.USAGE);
		return EXIT_CODE.CANNOT_EVALUATE;
	}
};
