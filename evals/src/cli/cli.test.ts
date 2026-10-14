import { spawnSync } from "node:child_process";
import { GATE_REASON, GATE_VERDICT } from "@lge/contracts";
import { A } from "@mobily/ts-belt";
import { describe, expect, it } from "vitest";
import { loadDataset } from "../dataset";
import { evaluate } from "../evaluate";
import { loadSuite } from "../suite";
import { createLocalTarget } from "../target/local-target";
import { EXIT_CODE, runCli, type TCliIo } from "./run-cli";

const DATASET = "evals/datasets/ticket-triage.jsonl";
const START = Date.UTC(2026, 9, 14, 2, 0);

const captureIo = (): TCliIo & { lines: Array<string>; errors: Array<string> } => {
	const lines: Array<string> = [];
	const errors: Array<string> = [];
	return {
		lines,
		errors,
		out: (line) => lines.push(line),
		err: (line) => errors.push(line),
		env: {},
		now: () => START,
		fetch: () => Promise.reject(new Error("no network in tests")),
	};
};

describe("evaluate against the in-process gateway", () => {
	it("passes a prompt that fixes the output format and fails a cheaper model that loses accuracy", async () => {
		const suite = loadSuite("evals/datasets/ticket-triage.suite.json");
		const dataset = loadDataset(suite.name, DATASET);
		const local = await createLocalTarget({ judgeModel: suite.judgeModel, seed: 42, startMs: START });
		const base = {
			target: local.target,
			suite,
			dataset,
			margin: 0.02,
			samples: 1,
			resamples: 1_000,
			confidence: 0.95,
			seed: 42,
			now: () => START,
		};
		const improved = await evaluate({
			...base,
			baseline: { reference: "ticket-triage@production", model: undefined },
			candidate: { reference: "ticket-triage@staging", model: undefined },
		});
		expect(improved.baseline.promptVersion).toBe(3);
		expect(improved.candidate.promptVersion).toBe(4);
		expect(improved.verdict).toBe(GATE_VERDICT.PASS);
		expect(improved.comparison.diff.low).toBeGreaterThan(0);
		const cheaper = await evaluate({
			...base,
			baseline: { reference: "ticket-triage@v4", model: undefined },
			candidate: { reference: "ticket-triage@v4", model: "chat-economy" },
		});
		expect(cheaper.verdict).toBe(GATE_VERDICT.FAIL);
		expect(cheaper.reason).not.toBe(GATE_REASON.NON_INFERIOR);
		expect(cheaper.comparison.losses).toBeGreaterThan(cheaper.comparison.wins);
		expect(A.length(cheaper.cases)).toBe(32);
		local.close();
	});
});

describe("runCli exit codes", () => {
	it("returns 0 when the gate passes and prints the verdict", async () => {
		const io = captureIo();
		const code = await runCli(
			[
				"gate",
				"--dataset",
				DATASET,
				"--baseline",
				"ticket-triage@production",
				"--candidate",
				"ticket-triage@staging",
				"--resamples",
				"500",
			],
			io,
		);
		expect(code).toBe(EXIT_CODE.PASS);
		expect(A.last(io.lines)).toContain("PASS");
	});

	it("returns 1 when a candidate regresses and 0 for the same pair under compare", async () => {
		const args = [
			"--dataset",
			DATASET,
			"--baseline",
			"ticket-triage@v4",
			"--candidate",
			"ticket-triage@v4",
			"--candidate-model",
			"chat-economy",
			"--resamples",
			"500",
		];
		expect(await runCli(["gate", ...args], captureIo())).toBe(EXIT_CODE.FAIL);
		expect(await runCli(["compare", ...args], captureIo())).toBe(EXIT_CODE.PASS);
	});

	it("returns 2 with usage text for bad input", async () => {
		const io = captureIo();
		expect(
			await runCli(["gate", "--dataset", "missing.jsonl", "--baseline", "a", "--candidate", "b"], io),
		).toBe(EXIT_CODE.CANNOT_EVALUATE);
		expect(await runCli(["launch"], captureIo())).toBe(EXIT_CODE.CANNOT_EVALUATE);
		expect(A.length(io.errors)).toBe(2);
	});
});

describe("the CLI as a process", () => {
	it("exits non-zero for a regression so a CI step fails", () => {
		const result = spawnSync(
			process.execPath,
			[
				"--import",
				"tsx",
				"--disable-warning=ExperimentalWarning",
				"evals/src/cli.ts",
				"gate",
				"--dataset",
				DATASET,
				"--baseline",
				"ticket-triage@v4",
				"--candidate",
				"ticket-triage@v4",
				"--candidate-model",
				"chat-economy",
				"--resamples",
				"500",
			],
			{ encoding: "utf8", timeout: 60_000 },
		);
		expect(result.status).toBe(EXIT_CODE.FAIL);
		expect(result.stdout).toContain("verdict FAIL");
	});
});
