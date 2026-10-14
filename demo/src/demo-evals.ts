import { API_PATH, HEADER, MEDIA_TYPE, type TEvalReport, type TEvalSummary } from "@lge/contracts";
import {
	createGatewayTarget,
	evaluate,
	LOCAL_BASE_URL,
	loadDataset,
	loadSuite,
	suitePathFor,
} from "@lge/evals";
import type { TVirtualClock } from "@lge/gateway";
import { ALIAS } from "./fixtures/keys";

export type TDemoRun = {
	dataset: string;
	baseline: string;
	candidate: string;
	candidateModel: string | undefined;
	day: number;
};

export type TDemoEvalDeps = {
	fetch: (url: string, init: RequestInit) => Promise<Response>;
	adminToken: string;
	apiKey: string;
	clock: TVirtualClock;
	seed: number;
};

const TICKETS = "evals/datasets/ticket-triage.jsonl";
const KB = "evals/datasets/kb-answer.jsonl";
const MARGIN = 0.02;
const RESAMPLES = 2_000;
const CONFIDENCE = 0.95;
const POST = "POST";
const BEARER = "Bearer ";

export const DEMO_RUNS: ReadonlyArray<TDemoRun> = [
	{
		dataset: KB,
		baseline: "kb-answer@production",
		candidate: "kb-answer@staging",
		candidateModel: undefined,
		day: -2.38,
	},
	{
		dataset: TICKETS,
		baseline: "ticket-triage@production",
		candidate: "ticket-triage@staging",
		candidateModel: undefined,
		day: -1.28,
	},
	{
		dataset: KB,
		baseline: "kb-answer@v2",
		candidate: "kb-answer@v2",
		candidateModel: ALIAS.LOCAL,
		day: -0.62,
	},
	{
		dataset: TICKETS,
		baseline: "ticket-triage@v4",
		candidate: "ticket-triage@v4",
		candidateModel: ALIAS.ECONOMY,
		day: -0.42,
	},
];

const publish = async (deps: TDemoEvalDeps, report: TEvalReport): Promise<TEvalSummary> => {
	const response = await deps.fetch(LOCAL_BASE_URL + API_PATH.ADMIN_EVAL_RUNS, {
		method: POST,
		headers: { [HEADER.AUTHORIZATION]: BEARER + deps.adminToken, [HEADER.CONTENT_TYPE]: MEDIA_TYPE.JSON },
		body: JSON.stringify(report),
	});
	return (await response.json()) as TEvalSummary;
};

export const runDemoEval = async (deps: TDemoEvalDeps, run: TDemoRun): Promise<TEvalSummary> => {
	const suite = loadSuite(suitePathFor(run.dataset));
	const report = await evaluate({
		target: createGatewayTarget({
			baseUrl: LOCAL_BASE_URL,
			apiKey: deps.apiKey,
			fetch: deps.fetch,
			now: deps.clock.now,
			judgeModel: suite.judgeModel,
		}),
		suite,
		dataset: loadDataset(suite.name, run.dataset),
		baseline: { reference: run.baseline, model: undefined },
		candidate: { reference: run.candidate, model: run.candidateModel },
		margin: MARGIN,
		samples: 1,
		resamples: RESAMPLES,
		confidence: CONFIDENCE,
		seed: deps.seed,
		now: deps.clock.now,
	});
	return publish(deps, report);
};
