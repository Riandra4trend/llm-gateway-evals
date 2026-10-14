import { A } from "@mobily/ts-belt";
import { match } from "ts-pattern";
import type { TResponderInput } from "../sim-types";
import { SIM_BRIEFING, SIM_TAGGING } from "./phrases";
import { fill, lastUserText } from "./text-tools";

const SENTENCE = /[^.!?\n]+[.!?]?/g;
const MIN_SENTENCE = 24;
const MAX_POINTS = 3;
const MAX_POINT_LENGTH = 140;
const ELLIPSIS = "...";

const shorten = (sentence: string): string =>
	sentence.length > MAX_POINT_LENGTH ? sentence.slice(0, MAX_POINT_LENGTH).trimEnd() + ELLIPSIS : sentence;

export const briefingReply = (input: TResponderInput, note: string): string => {
	const text = lastUserText(input.turns);
	const sentences = A.filter(
		A.map([...text.matchAll(SENTENCE)], (found) => found[0].trim()),
		(sentence) => sentence.length >= MIN_SENTENCE,
	);
	const points = A.mapWithIndex(A.take(sentences, MAX_POINTS), (index, sentence) =>
		fill(SIM_BRIEFING.POINT, { index: String(index + 1), point: shorten(sentence) }),
	);
	return A.join([SIM_BRIEFING.HEADER, ...points, note], SIM_BRIEFING.LINE_JOINER);
};

const topicOf = (text: string): string =>
	match(text)
		.when(
			(value) => /kirim|sampai|pengiriman/.test(value),
			() => SIM_TAGGING.TOPIC_DELIVERY,
		)
		.when(
			(value) => /ukuran|tukar/.test(value),
			() => SIM_TAGGING.TOPIC_SIZE,
		)
		.when(
			(value) => /aplikasi|error|bayar/.test(value),
			() => SIM_TAGGING.TOPIC_APP,
		)
		.when(
			(value) => /kemasan|penyok/.test(value),
			() => SIM_TAGGING.TOPIC_PACKAGING,
		)
		.otherwise(() => SIM_TAGGING.TOPIC_QUALITY);

const sentimentOf = (text: string): string =>
	match(text)
		.when(
			(value) => /error|lama|penyok|tidak sesuai|rusak/.test(value),
			() => SIM_TAGGING.NEGATIVE,
		)
		.when(
			(value) => /bagus|cepat|rapi|responsif|recommended/.test(value),
			() => SIM_TAGGING.POSITIVE,
		)
		.otherwise(() => SIM_TAGGING.NEUTRAL);

export const taggingReply = (input: TResponderInput): string => {
	const text = lastUserText(input.turns).toLowerCase();
	return JSON.stringify({ sentiment: sentimentOf(text), topic: topicOf(text) });
};
