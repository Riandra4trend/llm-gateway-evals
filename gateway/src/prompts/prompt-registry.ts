import {
	ERROR_CODE,
	mapPresent,
	PROMPT_LABEL,
	type TPrompt,
	type TPromptMessage,
	type TPromptReference,
	type TPromptVersion,
	type TPromptVersionInput,
} from "@lge/contracts";
import { A, D } from "@mobily/ts-belt";
import type { TClock } from "../platform/clock";
import { gatewayError } from "../platform/errors";
import { inTransaction, integer, json, type TDatabase, type TRow, text } from "../platform/sqlite";
import { variablesOf } from "./prompt-render";

export type TPromptRegistry = {
	list: () => ReadonlyArray<TPrompt>;
	get: (name: string) => TPrompt | null;
	createVersion: (name: string, input: TPromptVersionInput) => TPromptVersion;
	setLabel: (name: string, label: string, version: number) => void;
	resolve: (reference: Omit<TPromptReference, "variables">) => TPromptVersion;
};

const toVersion = (row: TRow): TPromptVersion => ({
	name: text(row, "name"),
	version: integer(row, "version"),
	messages: json<ReadonlyArray<TPromptMessage>>(row, "messages", []),
	variables: json<ReadonlyArray<string>>(row, "variables", []),
	note: text(row, "note"),
	createdAt: integer(row, "created_at"),
});

export const createPromptRegistry = (db: TDatabase, clock: TClock): TPromptRegistry => {
	const versionsOf = (name: string): ReadonlyArray<TPromptVersion> =>
		A.map(
			db
				.prepare("SELECT * FROM prompt_versions WHERE name = ? ORDER BY version DESC")
				.all(name) as ReadonlyArray<TRow>,
			toVersion,
		);

	const labelsOf = (name: string): Record<string, number> =>
		D.fromPairs(
			A.map(
				db
					.prepare("SELECT label, version FROM prompt_labels WHERE name = ?")
					.all(name) as ReadonlyArray<TRow>,
				(row): readonly [string, number] => [text(row, "label"), integer(row, "version")],
			),
		);

	const get = (name: string): TPrompt | null => {
		const row = db.prepare("SELECT * FROM prompts WHERE name = ?").get(name) as TRow | undefined;
		return row === undefined
			? null
			: { name, description: text(row, "description"), labels: labelsOf(name), versions: versionsOf(name) };
	};

	const list = (): ReadonlyArray<TPrompt> =>
		mapPresent(db.prepare("SELECT name FROM prompts ORDER BY name").all() as ReadonlyArray<TRow>, (row) =>
			get(text(row, "name")),
		);

	const createVersion = (name: string, input: TPromptVersionInput): TPromptVersion =>
		inTransaction(db, (): TPromptVersion => {
			const now = clock.now();
			db.prepare(
				"INSERT INTO prompts (name, description, created_at) VALUES (?, ?, ?) ON CONFLICT (name) DO UPDATE SET description = COALESCE(?, description)",
			).run(name, input.description ?? "", now, input.description ?? null);
			const latest = db
				.prepare("SELECT MAX(version) AS latest FROM prompt_versions WHERE name = ?")
				.get(name) as TRow;
			const version: TPromptVersion = {
				name,
				version: integer(latest, "latest") + 1,
				messages: input.messages,
				variables: variablesOf(input.messages),
				note: input.note,
				createdAt: now,
			};
			db.prepare(
				"INSERT INTO prompt_versions (name, version, messages, variables, note, created_at) VALUES (?, ?, ?, ?, ?, ?)",
			).run(
				name,
				version.version,
				JSON.stringify(version.messages),
				JSON.stringify(version.variables),
				version.note,
				now,
			);
			return version;
		});

	const setLabel = (name: string, label: string, version: number): void => {
		const exists = db
			.prepare("SELECT 1 AS found FROM prompt_versions WHERE name = ? AND version = ?")
			.get(name, version);
		if (exists === undefined) {
			throw gatewayError(ERROR_CODE.PROMPT_NOT_FOUND, { name, version });
		}
		db.prepare(
			"INSERT INTO prompt_labels (name, label, version, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT (name, label) DO UPDATE SET version = excluded.version, updated_at = excluded.updated_at",
		).run(name, label, version, clock.now());
	};

	const resolve = (reference: Omit<TPromptReference, "variables">): TPromptVersion => {
		const prompt = get(reference.name);
		const labels = prompt?.labels ?? {};
		const wanted =
			reference.version ??
			(reference.label === undefined
				? (labels[PROMPT_LABEL.PRODUCTION] ?? A.head(prompt?.versions ?? [])?.version)
				: labels[reference.label]);
		const found = A.find(prompt?.versions ?? [], (version) => version.version === wanted);
		if (found === undefined || found === null) {
			throw gatewayError(ERROR_CODE.PROMPT_NOT_FOUND, {
				name: reference.name,
				label: reference.label ?? null,
			});
		}
		return found;
	};

	return { list, get, createVersion, setLabel, resolve };
};
