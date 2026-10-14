import { MEDIA_TYPE, PROVIDER_KIND } from "@lge/contracts";
import { A } from "@mobily/ts-belt";
import { match } from "ts-pattern";
import type { TClock } from "../platform/clock";
import type { TFetch } from "../providers/http/post";
import { defaultResponder } from "./responders";
import { simErrorResponse } from "./sim-errors";
import { simJsonBody, simStreamFrames } from "./sim-format";
import { faultFor, latencyPlan, NO_FAULTS, profileOf, type TFaultPlan } from "./sim-latency";
import { parseSimRequest, vendorOf } from "./sim-protocols";
import { createRandom } from "./sim-random";
import { jsonResponse, piecesOf, streamResponse, timedFrames } from "./sim-stream";
import {
	SIM_FAULT,
	type TModelProfile,
	type TResponder,
	type TSimReply,
	type TSimRequest,
} from "./sim-types";
import { SIM_WIRE } from "./sim-wire";

export type TSimulatorOptions = {
	clock: TClock;
	hosts: Readonly<Record<string, string>>;
	responder?: TResponder;
	faults?: TFaultPlan;
	seed?: number;
};

export type TSimulator = {
	fetch: TFetch;
	requests: ReadonlyArray<TSimRequest>;
	setFaults: (plan: TFaultPlan) => void;
};

const CHARS_PER_TOKEN = 4;
const MESSAGE_TOKENS = 3;
const WORDS_PER_PIECE = 2;
const HANG_MS = 3_600_000;
const ERROR_LATENCY_SHARE = 0.3;
const NOT_FOUND = 404;
const STALL_AFTER_FRAMES = 3;

const countTokens = (text: string): number => Math.max(1, Math.ceil(text.length / CHARS_PER_TOKEN));

const buildReply = (request: TSimRequest, profile: TModelProfile, responder: TResponder): TSimReply => {
	const full = responder({
		model: request.model,
		turns: request.turns,
		jsonMode: request.jsonMode,
		quality: profile.quality,
	});
	const limit = request.maxTokens * CHARS_PER_TOKEN;
	const text = full.length > limit ? full.slice(0, limit) : full;
	return {
		text,
		truncated: full.length > limit,
		inputTokens: A.reduce(request.turns, 0, (sum, turn) => sum + countTokens(turn.content) + MESSAGE_TOKENS),
		outputTokens: countTokens(text),
	};
};

const readBody = (init: RequestInit): unknown => {
	try {
		return typeof init.body === "string" ? JSON.parse(init.body) : null;
	} catch {
		return null;
	}
};

export const createSimulator = (options: TSimulatorOptions): TSimulator => {
	const random = createRandom(options.seed ?? 7);
	const responder = options.responder ?? defaultResponder;
	const requests: Array<TSimRequest> = [];
	let faults = options.faults ?? NO_FAULTS;
	let sequence = 0;

	const fetch: TFetch = async (url: string, init: RequestInit): Promise<Response> => {
		const target = new URL(url);
		const vendor = vendorOf(target);
		const signal = init.signal ?? undefined;
		const request =
			vendor === null
				? null
				: parseSimRequest(vendor, target, readBody(init), options.hosts[target.host] ?? target.host);
		if (request === null) {
			return jsonResponse(NOT_FOUND, { error: SIM_WIRE.SIMULATED_FAILURE });
		}
		requests.push(request);
		sequence += 1;
		const clock = options.clock;
		const fault = faultFor(faults, request.providerId, clock.now(), random);
		const profile = profileOf(request.model);
		const reply = buildReply(request, profile, responder);
		const latency = latencyPlan(profile, reply.inputTokens, random, fault === SIM_FAULT.SLOW);
		const meta = {
			id: `${request.vendor === PROVIDER_KIND.ANTHROPIC ? SIM_WIRE.ID_PREFIX_ANTHROPIC : SIM_WIRE.ID_PREFIX_OPENAI}${sequence}`,
			created: clock.now(),
		};
		const generationMs = reply.outputTokens * latency.perTokenMs;
		return match(fault)
			.with(SIM_FAULT.HANG, async (): Promise<Response> => {
				await clock.sleep(HANG_MS, signal);
				return jsonResponse(500, simErrorResponse(request.vendor, SIM_FAULT.SERVER_ERROR).body);
			})
			.with(
				SIM_FAULT.SERVER_ERROR,
				SIM_FAULT.RATE_LIMITED,
				SIM_FAULT.OVERLOADED,
				async (kind): Promise<Response> => {
					await clock.sleep(latency.firstTokenMs * ERROR_LATENCY_SHARE, signal);
					const error = simErrorResponse(request.vendor, kind);
					return jsonResponse(error.status, error.body, error.headers);
				},
			)
			.otherwise(async (): Promise<Response> => {
				if (!request.stream) {
					await clock.sleep(latency.firstTokenMs + generationMs, signal);
					return jsonResponse(200, simJsonBody(request, reply, meta));
				}
				const frames = simStreamFrames(request, reply, piecesOf(reply.text, WORDS_PER_PIECE), meta);
				const contentType =
					request.vendor === PROVIDER_KIND.OLLAMA ? MEDIA_TYPE.NDJSON : MEDIA_TYPE.EVENT_STREAM;
				const restDelay = generationMs / Math.max(1, frames.length - 1);
				return streamResponse(
					timedFrames(
						frames,
						latency.firstTokenMs,
						restDelay,
						fault === SIM_FAULT.STALL ? STALL_AFTER_FRAMES : null,
					),
					contentType,
					clock,
					signal,
				);
			});
	};

	return {
		fetch,
		requests,
		setFaults: (plan: TFaultPlan): void => {
			faults = plan;
		},
	};
};
