import {
	API_PATH,
	CACHE_DIRECTIVE,
	CHAT_ROLE,
	chatCompletionResponseSchema,
	errorEnvelopeSchema,
	FALLBACK_DIRECTIVE,
	HEADER,
	MEDIA_TYPE,
	pathWith,
	promptVersionSchema,
} from "@lge/contracts";
import { A } from "@mobily/ts-belt";
import { z } from "zod";
import { EEvalInput, EVAL_ISSUE } from "../eval-errors";
import { extractJson, type TJudgeVerdict } from "../graders";
import { fillMessage } from "../messages/grades/message";
import { JUDGE_MESSAGE } from "../messages/judge/message";
import {
	type TCompletion,
	type TEvalTarget,
	type TFetch,
	type TVariantSpec,
	VERSION_REFERENCE,
} from "./target-types";

export type TGatewayTargetOptions = {
	baseUrl: string;
	apiKey: string;
	fetch: TFetch;
	now: () => number;
	judgeModel: string;
};

const judgeSchema = z.object({ score: z.number().int().min(1).max(5), reason: z.string().default("") });
const POST = "POST";
const BEARER = "Bearer ";
const LABEL_QUERY = "?label=";
const DETERMINISTIC = 0;

export const createGatewayTarget = (options: TGatewayTargetOptions): TEvalTarget => {
	const headers = {
		[HEADER.AUTHORIZATION]: BEARER + options.apiKey,
		[HEADER.CONTENT_TYPE]: MEDIA_TYPE.JSON,
		[HEADER.CACHE_CONTROL]: CACHE_DIRECTIVE.NO_STORE,
		[HEADER.FALLBACK_CONTROL]: FALLBACK_DIRECTIVE.OFF,
	};

	const chat = async (body: Record<string, unknown>): Promise<TCompletion> => {
		const started = options.now();
		const response = await options.fetch(options.baseUrl + API_PATH.CHAT_COMPLETIONS, {
			method: POST,
			headers,
			body: JSON.stringify({ temperature: DETERMINISTIC, ...body }),
		});
		const latencyMs = options.now() - started;
		const payload: unknown = await response.json();
		if (!response.ok) {
			const envelope = errorEnvelopeSchema.safeParse(payload);
			return {
				output: "",
				latencyMs,
				costMicroIdr: 0,
				errorCode: envelope.data?.error.code ?? String(response.status),
			};
		}
		const parsed = chatCompletionResponseSchema.parse(payload);
		return {
			output: A.head(parsed.choices)?.message.content ?? "",
			latencyMs,
			costMicroIdr: Number(response.headers.get(HEADER.GATEWAY_COST) ?? 0),
			errorCode: null,
		};
	};

	const resolveVersion = async (prompt: string, reference: string): Promise<number> => {
		const pinned = VERSION_REFERENCE.exec(reference)?.[1];
		if (pinned !== undefined) {
			return Number(pinned);
		}
		const response = await options.fetch(
			options.baseUrl +
				pathWith(API_PATH.PROMPT, { name: prompt }) +
				LABEL_QUERY +
				encodeURIComponent(reference),
			{ headers },
		);
		if (!response.ok) {
			throw new EEvalInput(EVAL_ISSUE.UNKNOWN_VARIANT, { prompt, reference, status: response.status });
		}
		return promptVersionSchema.parse(await response.json()).version;
	};

	const complete = (
		variant: TVariantSpec,
		variables: Readonly<Record<string, string>>,
	): Promise<TCompletion> =>
		chat({
			model: variant.model,
			prompt: { name: variant.prompt, version: variant.promptVersion, variables },
		});

	const judge = async (rubric: string, question: string, answer: string): Promise<TJudgeVerdict | null> => {
		const result = await chat({
			model: options.judgeModel,
			messages: [
				{
					role: CHAT_ROLE.SYSTEM,
					content: fillMessage(A.join(JUDGE_MESSAGE.SYSTEM, JUDGE_MESSAGE.LINE_JOINER), { rubric }),
				},
				{ role: CHAT_ROLE.USER, content: fillMessage(JUDGE_MESSAGE.USER, { question, answer }) },
			],
		});
		const parsed = judgeSchema.safeParse(extractJson(result.output));
		return parsed.success ? parsed.data : null;
	};

	return { resolveVersion, complete, judge };
};
