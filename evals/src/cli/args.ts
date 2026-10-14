import { parseArgs } from "node:util";
import { z } from "zod";

export const CLI_COMMAND = {
	GATE: "gate",
	COMPARE: "compare",
} as const;
export type TCliCommand = (typeof CLI_COMMAND)[keyof typeof CLI_COMMAND];

export const CLI_DEFAULT = {
	MARGIN: 0.02,
	SAMPLES: 1,
	RESAMPLES: 2_000,
	CONFIDENCE: 0.95,
	SEED: 42,
} as const;

const STRING = "string";
const BOOLEAN = "boolean";

export const cliArgsSchema = z.object({
	command: z.enum(CLI_COMMAND),
	dataset: z.string().min(1),
	baseline: z.string().min(1),
	candidate: z.string().min(1),
	baselineModel: z.string().min(1).optional(),
	candidateModel: z.string().min(1).optional(),
	margin: z.coerce.number().min(0).max(1).default(CLI_DEFAULT.MARGIN),
	samples: z.coerce.number().int().min(1).max(10).default(CLI_DEFAULT.SAMPLES),
	resamples: z.coerce.number().int().min(100).max(100_000).default(CLI_DEFAULT.RESAMPLES),
	confidence: z.coerce.number().gt(0.5).lt(1).default(CLI_DEFAULT.CONFIDENCE),
	seed: z.coerce.number().int().default(CLI_DEFAULT.SEED),
	gateway: z.url().optional(),
	config: z.string().optional(),
	prompts: z.string().optional(),
	out: z.string().optional(),
	publish: z.boolean().default(false),
});
export type TCliArgs = z.infer<typeof cliArgsSchema>;

export const parseCliArgs = (argv: ReadonlyArray<string>): TCliArgs => {
	const { values, positionals } = parseArgs({
		args: [...argv],
		allowPositionals: true,
		options: {
			dataset: { type: STRING },
			baseline: { type: STRING },
			candidate: { type: STRING },
			"baseline-model": { type: STRING },
			"candidate-model": { type: STRING },
			margin: { type: STRING },
			samples: { type: STRING },
			resamples: { type: STRING },
			confidence: { type: STRING },
			seed: { type: STRING },
			gateway: { type: STRING },
			config: { type: STRING },
			prompts: { type: STRING },
			out: { type: STRING },
			publish: { type: BOOLEAN },
		},
	});
	return cliArgsSchema.parse({
		command: positionals[0],
		dataset: values.dataset,
		baseline: values.baseline,
		candidate: values.candidate,
		baselineModel: values["baseline-model"],
		candidateModel: values["candidate-model"],
		margin: values.margin,
		samples: values.samples,
		resamples: values.resamples,
		confidence: values.confidence,
		seed: values.seed,
		gateway: values.gateway,
		config: values.config,
		prompts: values.prompts,
		out: values.out,
		publish: values.publish,
	});
};
