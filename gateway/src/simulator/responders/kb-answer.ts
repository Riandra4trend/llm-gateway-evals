import { A } from "@mobily/ts-belt";
import { hashUnit } from "../sim-random";
import type { TResponderInput } from "../sim-types";
import { SIM_INSTRUCTION, SIM_KB } from "./phrases";
import { lastUserText, overlap, systemText, wordsOf } from "./text-tools";

type TDocument = {
	id: string;
	text: string;
	score: number;
};

const DOCUMENT_LINE = /\[(KB-\d+)\]\s*([^\n]+)/g;
const QUESTION_LINE = /Pertanyaan:\s*([^\n]+)/i;
const FIRST_SENTENCE = /^[^.!?]+[.!?]?/;
const SECOND_SOURCE_RATIO = 0.75;

const documentsIn = (text: string, question: string): ReadonlyArray<TDocument> => {
	const questionWords = wordsOf(question);
	return A.sortBy(
		A.map([...text.matchAll(DOCUMENT_LINE)], (found) => ({
			id: found[1] ?? "",
			text: (found[2] ?? "").trim(),
			score: overlap(wordsOf(found[2] ?? ""), questionWords),
		})),
		(document) => -document.score,
	);
};

export const kbAnswerReply = (input: TResponderInput): string => {
	const user = lastUserText(input.turns);
	const system = systemText(input.turns).toLowerCase();
	const question = QUESTION_LINE.exec(user)?.[1] ?? user;
	const ranked = documentsIn(user, question);
	const skilled = hashUnit(`${input.model}|${question}`) < input.quality;
	const chosen = skilled ? A.head(ranked) : (A.get(ranked, 1) ?? A.head(ranked));
	if (chosen === undefined || chosen === null) {
		return SIM_KB.NO_DOCUMENT;
	}
	const runnerUp = A.get(ranked, 1);
	const cite = system.includes(SIM_INSTRUCTION.CITE);
	const second =
		skilled &&
		runnerUp !== undefined &&
		runnerUp !== null &&
		runnerUp.score >= chosen.score * SECOND_SOURCE_RATIO
			? [runnerUp]
			: [];
	const sources = [chosen, ...second];
	const body = A.join(
		A.map(sources, (document) => {
			const sentence = FIRST_SENTENCE.exec(document.text)?.[0]?.trim() ?? document.text;
			return cite ? `${sentence} [${document.id}]` : sentence;
		}),
		" ",
	);
	return A.join(
		[...(system.includes(SIM_INSTRUCTION.POLITE) ? [SIM_KB.POLITE_OPENER] : []), body, SIM_KB.CLOSER],
		" ",
	);
};
