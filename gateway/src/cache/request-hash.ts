import { A, D, G } from "@mobily/ts-belt";
import { match } from "ts-pattern";
import { sha256Hex } from "../platform/ids";

export type TCacheableRequest = {
	scope: string;
	alias: string;
	messages: ReadonlyArray<{ role: string; content: string }>;
	maxTokens: number;
	temperature: number;
	topP: number;
	stop: ReadonlyArray<string>;
	seed: number | null;
	jsonMode: boolean;
};

const NULL_JSON = "null";

const compareText = (left: string, right: string): number => (left < right ? -1 : Number(left > right));

export const normaliseContent = (content: string): string =>
	content
		.normalize("NFC")
		.replace(/[ \t]+/g, " ")
		.replace(/ *\n */g, "\n")
		.trim();

export const canonicalJson = (value: unknown): string =>
	match(value)
		.when(G.isArray, (items) => `[${A.join(A.map(items as ReadonlyArray<unknown>, canonicalJson), ",")}]`)
		.when(G.isObject, (record) => {
			const entries = record as Record<string, unknown>;
			const keys = A.sort(D.keys(entries) as ReadonlyArray<string>, compareText);
			return `{${A.join(
				A.map(keys, (key) => `${JSON.stringify(key)}:${canonicalJson(entries[key])}`),
				",",
			)}}`;
		})
		.otherwise((primitive) => JSON.stringify(primitive) ?? NULL_JSON);

export const cacheKeyFor = (request: TCacheableRequest): string =>
	sha256Hex(
		canonicalJson({
			...request,
			messages: A.map(request.messages, (message) => ({
				role: message.role,
				content: normaliseContent(message.content),
			})),
			stop: A.sort(request.stop, compareText),
		}),
	);
