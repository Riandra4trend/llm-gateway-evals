import { APP_VERSION, createLogger, LOG_EVENT, LOG_LEVEL } from "@lge/gateway";
import { EXIT_CODE, runCli } from "./cli/run-cli";
import { CLI_MESSAGE } from "./messages/cli/message";

const SERVICE = "llm-evals";
const ENVIRONMENT = "cli";

const logger = createLogger({
	service: SERVICE,
	version: APP_VERSION,
	env: ENVIRONMENT,
	level: LOG_LEVEL.INFO,
});

const exitCode = await runCli(process.argv.slice(2), {
	out: (line: string): void => {
		process.stdout.write(`${line}\n`);
	},
	err: (line: string): void => {
		process.stderr.write(`${line}\n`);
	},
	env: process.env,
	now: Date.now,
	fetch: (url: string, init: RequestInit): Promise<Response> => fetch(url, init),
}).catch((error: unknown): number => {
	logger.error(LOG_EVENT.EVAL_CLI_FAILED, { err: error });
	process.stderr.write(`${CLI_MESSAGE.UNEXPECTED_ERROR}\n`);
	return EXIT_CODE.CANNOT_EVALUATE;
});

process.exitCode = exitCode;
