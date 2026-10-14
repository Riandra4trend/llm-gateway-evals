import { A } from "@mobily/ts-belt";
import { hashUnit, pick } from "../sim-random";
import type { TResponderInput } from "../sim-types";
import { SIM_PHRASES_EN, SIM_PHRASES_ID } from "./phrases";
import { fill, isIndonesian, lastUserText, placeholdersIn, topicWords } from "./text-tools";

const TOPIC_WORD_LIMIT = 3;
const SENTENCE_JOINER = " ";
const MIN_DETAILS = 2;
const DETAIL_SPREAD = 3;

export const generalReply = (input: TResponderInput): string => {
	const question = lastUserText(input.turns);
	const phrases = isIndonesian(question) ? SIM_PHRASES_ID : SIM_PHRASES_EN;
	const seed = `${input.model}|${question}`;
	const topics = topicWords(question, TOPIC_WORD_LIMIT);
	const topic = A.isEmpty(topics) ? phrases.FALLBACK_TOPIC : A.join(topics, phrases.TOPIC_JOINER);
	const placeholders = placeholdersIn(question);
	const nextCount = 1 + Math.floor(hashUnit(`${seed}|length`) * 2);
	const next = A.take(
		A.sortBy(phrases.NEXT, (sentence) => hashUnit(`${seed}|${sentence}`)),
		nextCount,
	);
	const details = A.take(
		A.sortBy(phrases.DETAILS, (sentence) => hashUnit(`${seed}|detail|${sentence}`)),
		MIN_DETAILS + Math.floor(hashUnit(`${seed}|details`) * DETAIL_SPREAD),
	);
	return A.join(
		[
			pick(phrases.OPENERS, hashUnit(`${seed}|opener`)),
			fill(pick(phrases.TOPIC, hashUnit(`${seed}|topic`)), { topic }),
			...details,
			...(A.isEmpty(placeholders)
				? []
				: [fill(phrases.PLACEHOLDERS, { placeholders: A.join(placeholders, phrases.LIST_JOINER) })]),
			...next,
		],
		SENTENCE_JOINER,
	);
};
