import { CHAT_ROLE } from "@lge/contracts";
import { A } from "@mobily/ts-belt";
import type { TSimTurn } from "../sim-types";

const INDONESIAN_MARKERS: ReadonlySet<string> = new Set([
	"yang",
	"dan",
	"saya",
	"untuk",
	"dengan",
	"tidak",
	"apa",
	"bagaimana",
	"mohon",
	"tolong",
	"sudah",
	"belum",
	"ke",
	"di",
]);

const STOP_WORDS: ReadonlySet<string> = new Set([
	"tolong",
	"mohon",
	"bantu",
	"sudah",
	"belum",
	"karena",
	"dengan",
	"untuk",
	"bagaimana",
	"please",
	"could",
	"would",
	"there",
	"about",
	"hello",
	"halo",
	"terima",
	"kasih",
]);

const PLACEHOLDER = /\[[A-Z_]+_\d+\]/g;
const WORD = /[a-zA-ZÀ-ɏ]{5,}/g;

export const lastUserText = (turns: ReadonlyArray<TSimTurn>): string =>
	A.last(A.filter(turns, (turn) => turn.role === CHAT_ROLE.USER))?.content ?? "";

export const systemText = (turns: ReadonlyArray<TSimTurn>): string =>
	A.join(
		A.map(
			A.filter(turns, (turn) => turn.role === CHAT_ROLE.SYSTEM),
			(turn) => turn.content,
		),
		"\n",
	);

export const isIndonesian = (text: string): boolean =>
	A.length(A.filter(text.toLowerCase().split(/\W+/), (word) => INDONESIAN_MARKERS.has(word))) >= 2;

export const placeholdersIn = (text: string): ReadonlyArray<string> =>
	A.uniq(A.map([...text.matchAll(PLACEHOLDER)], (found) => found[0]));

export const topicWords = (text: string, limit: number): ReadonlyArray<string> =>
	A.take(
		A.uniq(
			A.filter(
				A.map([...text.replace(PLACEHOLDER, " ").matchAll(WORD)], (found) => found[0].toLowerCase()),
				(word) => !STOP_WORDS.has(word),
			),
		),
		limit,
	);

export const fill = (template: string, values: Readonly<Record<string, string>>): string =>
	template.replace(/\{(\w+)\}/g, (whole: string, key: string): string => values[key] ?? whole);

export const wordsOf = (text: string): ReadonlySet<string> =>
	new Set(A.map([...text.toLowerCase().matchAll(/[a-z0-9À-ɏ]{4,}/g)], (found) => found[0]));

export const overlap = (left: ReadonlySet<string>, right: ReadonlySet<string>): number =>
	A.length(A.filter([...left], (word) => right.has(word)));
