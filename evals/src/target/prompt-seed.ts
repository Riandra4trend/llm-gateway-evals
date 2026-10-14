import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import {
	API_PATH,
	HEADER,
	MEDIA_TYPE,
	pathWith,
	promptMessageSchema,
	type TKeyCreated,
	type TKeyCreateInput,
} from "@lge/contracts";
import { A, D } from "@mobily/ts-belt";
import { z } from "zod";
import { EEvalInput, EVAL_ISSUE } from "../eval-errors";
import { inSequence } from "../runner";
import type { TFetch } from "./target-types";

export const promptFileSchema = z.object({
	name: z.string(),
	description: z.string(),
	versions: z.array(z.object({ note: z.string(), messages: z.array(promptMessageSchema).min(1) })).min(1),
	labels: z.record(z.string(), z.int().positive()),
});
export type TPromptFile = z.infer<typeof promptFileSchema>;

const PROMPT_FILE = /\.json$/;
const POST = "POST";
const BEARER = "Bearer ";

export const loadPromptFiles = (directory: string): ReadonlyArray<TPromptFile> =>
	A.map(
		A.filter(readdirSync(directory), (file) => PROMPT_FILE.test(file)),
		(file) => promptFileSchema.parse(JSON.parse(readFileSync(join(directory, file), "utf8"))),
	);

const adminPost = async (
	fetch: TFetch,
	baseUrl: string,
	adminToken: string,
	path: string,
	body: unknown,
): Promise<unknown> => {
	const response = await fetch(baseUrl + path, {
		method: POST,
		headers: { [HEADER.AUTHORIZATION]: BEARER + adminToken, [HEADER.CONTENT_TYPE]: MEDIA_TYPE.JSON },
		body: JSON.stringify(body),
	});
	if (!response.ok) {
		throw new EEvalInput(EVAL_ISSUE.GATEWAY_REFUSED, { path, status: response.status });
	}
	return response.json();
};

export const seedPrompts = async (
	fetch: TFetch,
	baseUrl: string,
	adminToken: string,
	files: ReadonlyArray<TPromptFile>,
): Promise<void> => {
	await inSequence(files, async (file) => {
		await inSequence(file.versions, (version) =>
			adminPost(fetch, baseUrl, adminToken, pathWith(API_PATH.ADMIN_PROMPT_VERSIONS, { name: file.name }), {
				description: file.description,
				messages: version.messages,
				note: version.note,
			}),
		);
		await inSequence(D.toPairs(file.labels), ([label, version]) =>
			adminPost(fetch, baseUrl, adminToken, pathWith(API_PATH.ADMIN_PROMPT_LABELS, { name: file.name }), {
				label,
				version,
			}),
		);
	});
};

export const createApiKey = async (
	fetch: TFetch,
	baseUrl: string,
	adminToken: string,
	input: TKeyCreateInput,
): Promise<string> =>
	((await adminPost(fetch, baseUrl, adminToken, API_PATH.ADMIN_KEYS, input)) as TKeyCreated).secret;
