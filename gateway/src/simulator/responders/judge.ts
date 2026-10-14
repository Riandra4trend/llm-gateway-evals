import { A } from "@mobily/ts-belt";
import { hashUnit } from "../sim-random";
import type { TResponderInput } from "../sim-types";
import { SIM_JUDGE } from "./phrases";
import { lastUserText, overlap, wordsOf } from "./text-tools";

const CITATION = /\[KB-\d+\]/;
const MIN_LENGTH = 60;
const MAX_LENGTH = 520;
const BASE_SCORE = 2;
const MIN_SCORE = 1;
const MAX_SCORE = 5;

const sectionAfter = (text: string, label: string): string => {
	const start = text.indexOf(label);
	if (start === -1) {
		return "";
	}
	const rest = text.slice(start + label.length);
	const nextLabel = rest.search(/\n[A-Z][a-z]+:/);
	return (nextLabel === -1 ? rest : rest.slice(0, nextLabel)).trim();
};

export const judgeReply = (input: TResponderInput): string => {
	const user = lastUserText(input.turns);
	const answer = sectionAfter(user, SIM_JUDGE.ANSWER_LABEL);
	const question = sectionAfter(user, SIM_JUDGE.QUESTION_LABEL);
	const cited = CITATION.test(answer);
	const sized = answer.length >= MIN_LENGTH && answer.length <= MAX_LENGTH;
	const onTopic = overlap(wordsOf(answer), wordsOf(question)) >= 2;
	const noise = hashUnit(`${input.model}|${answer}`) > input.quality ? -1 : 0;
	const score = Math.min(
		MAX_SCORE,
		Math.max(MIN_SCORE, BASE_SCORE + Number(cited) + Number(sized) + Number(onTopic) + noise),
	);
	const reason = A.join(
		[
			cited ? SIM_JUDGE.REASON_CITED : SIM_JUDGE.REASON_UNCITED,
			sized ? SIM_JUDGE.REASON_LENGTH_OK : SIM_JUDGE.REASON_LENGTH_BAD,
			onTopic ? SIM_JUDGE.REASON_ON_TOPIC : SIM_JUDGE.REASON_OFF_TOPIC,
		],
		SIM_JUDGE.REASON_JOINER,
	);
	return JSON.stringify({ score, reason });
};
