import {
	MS_PER_DAY,
	MS_PER_HOUR,
	MS_PER_MINUTE,
	type TChatCompletionRequestInput,
	WIB_OFFSET_MS,
} from "@lge/contracts";
import type { TPromptFile } from "@lge/evals";
import { A, D } from "@mobily/ts-belt";
import type { TDemoRun } from "./demo-evals";
import { buildBody } from "./fixtures/bodies";
import type { TRandom } from "./fixtures/identities";
import { DEMO_KEY, type TDemoKey } from "./fixtures/keys";

export const ACTION = {
	CHAT: "chat",
	PROMPT_VERSION: "prompt_version",
	PROMPT_LABEL: "prompt_label",
	REVOKE: "revoke",
	EVAL_RUN: "eval_run",
} as const;

export type TAction =
	| { kind: typeof ACTION.CHAT; at: number; keyName: string; body: TChatCompletionRequestInput }
	| { kind: typeof ACTION.PROMPT_VERSION; at: number; prompt: TPromptFile; index: number }
	| { kind: typeof ACTION.PROMPT_LABEL; at: number; name: string; label: string; version: number }
	| { kind: typeof ACTION.REVOKE; at: number; keyName: string }
	| { kind: typeof ACTION.EVAL_RUN; at: number; run: TDemoRun };

const HOUR_WEIGHTS: ReadonlyArray<number> = [
	0.2, 0.1, 0.1, 0.1, 0.1, 0.3, 0.6, 1.2, 2.2, 3, 3.2, 3, 2, 2.8, 3, 2.9, 2.4, 1.8, 1.4, 1.6, 1.5, 1.1, 0.7,
	0.4,
];
const TOTAL_WEIGHT = A.reduce(HOUR_WEIGHTS, 0, (sum, weight) => sum + weight);
const WEEKEND_FACTOR = 0.45;
const SATURDAY = 6;
const SUNDAY = 0;
const VOLUME_SPREAD = 0.15;
const LABEL_DELAY_MS = MS_PER_MINUTE;
const REVOKE_AFTER_DAYS = 3;
const REVOKE_HOUR = 9;

const PROMPT_DAYS: Readonly<Record<string, ReadonlyArray<number>>> = {
	"cs-reply": [-7, -3.4],
	"ticket-triage": [-6.6, -5.5, -4.3, -1.3],
	"kb-answer": [-6.5, -2.4],
};

const sampleHour = (random: TRandom): number => {
	const target = random() * TOTAL_WEIGHT;
	const reached = A.reduceWithIndex(HOUR_WEIGHTS, { sum: 0, hour: -1 }, (state, weight, hour) =>
		state.hour === -1 && state.sum + weight >= target
			? { sum: state.sum + weight, hour }
			: { ...state, sum: state.sum + weight },
	);
	return reached.hour === -1 ? 12 : reached.hour;
};

const isWeekend = (dayStart: number): boolean => {
	const weekday = new Date(dayStart + WIB_OFFSET_MS).getUTCDay();
	return weekday === SATURDAY || weekday === SUNDAY;
};

const chatAction = (key: TDemoKey, at: number, random: TRandom): TAction => ({
	kind: ACTION.CHAT,
	at,
	keyName: key.input.name,
	body: buildBody({
		keyName: key.input.name,
		random,
		cacheable: random() < key.cacheableShare,
		stream: random() < key.streamShare,
	}),
});

export const planChats = (
	todayStart: number,
	days: number,
	keys: ReadonlyArray<TDemoKey>,
	random: TRandom,
): ReadonlyArray<TAction> =>
	A.flat(
		A.makeWithIndex(days + 1, (dayIndex) => {
			const dayStart = todayStart - (days - dayIndex) * MS_PER_DAY;
			const factor = isWeekend(dayStart) ? WEEKEND_FACTOR : 1;
			return A.flat(
				A.map(keys, (key) => {
					if (dayIndex < key.activeDays[0] || dayIndex >= key.activeDays[1]) {
						return [];
					}
					const count = Math.round(key.perDay * factor * (1 - VOLUME_SPREAD + random() * VOLUME_SPREAD * 2));
					const regular = A.makeWithIndex(count, () =>
						chatAction(
							key,
							dayStart + sampleHour(random) * MS_PER_HOUR + Math.floor(random() * MS_PER_HOUR),
							random,
						),
					);
					const burst = key.burst;
					const bursts =
						burst === null
							? []
							: A.makeWithIndex(burst.count, (index) =>
									chatAction(key, dayStart + burst.hourWib * MS_PER_HOUR + index * burst.spacingMs, random),
								);
					return [...regular, ...bursts];
				}),
			);
		}),
	);

export const planPrompts = (
	todayStart: number,
	prompts: ReadonlyArray<TPromptFile>,
): ReadonlyArray<TAction> =>
	A.flat(
		A.map(prompts, (prompt) => {
			const times = A.mapWithIndex(prompt.versions, (index) => {
				const day = A.get(PROMPT_DAYS[prompt.name] ?? [], index) ?? -7 + index;
				return todayStart + Math.round(day * MS_PER_DAY) + MS_PER_MINUTE;
			});
			const versions = A.mapWithIndex(
				times,
				(index, at): TAction => ({ kind: ACTION.PROMPT_VERSION, at, prompt, index }),
			);
			const labels = A.flat(
				A.map(D.toPairs(prompt.labels), ([label, finalVersion]) =>
					A.mapWithIndex(
						A.take(times, finalVersion),
						(index, at): TAction => ({
							kind: ACTION.PROMPT_LABEL,
							at: at + LABEL_DELAY_MS,
							name: prompt.name,
							label,
							version: index + 1,
						}),
					),
				),
			);
			return [...versions, ...labels];
		}),
	);

export const planRevocations = (
	todayStart: number,
	days: number,
	keys: ReadonlyArray<TDemoKey>,
): ReadonlyArray<TAction> =>
	A.map(
		A.filter(keys, (key) => key.revokeAtEnd),
		(key): TAction => ({
			kind: ACTION.REVOKE,
			at: todayStart - (days - REVOKE_AFTER_DAYS) * MS_PER_DAY + REVOKE_HOUR * MS_PER_HOUR,
			keyName: key.input.name,
		}),
	);

export const planEvalRuns = (todayStart: number, runs: ReadonlyArray<TDemoRun>): ReadonlyArray<TAction> =>
	A.map(
		runs,
		(run): TAction => ({ kind: ACTION.EVAL_RUN, at: todayStart + Math.round(run.day * MS_PER_DAY), run }),
	);

export const EVAL_KEY_NAME = DEMO_KEY.EVALS;
