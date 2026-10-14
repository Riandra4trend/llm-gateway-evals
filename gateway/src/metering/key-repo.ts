import { KEY_STATUS, PII_MODE, type TKeyStatus, type TPiiMode } from "@lge/contracts";
import { A } from "@mobily/ts-belt";
import { z } from "zod";
import {
	asFlag,
	flag,
	integer,
	json,
	optionalInteger,
	type TDatabase,
	type TRow,
	text,
} from "../platform/sqlite";

export type TKeyRecord = {
	id: string;
	name: string;
	team: string;
	prefix: string;
	secretHash: string;
	status: TKeyStatus;
	piiMode: TPiiMode;
	cacheEnabled: boolean;
	allowedModels: ReadonlyArray<string>;
	rpmLimit: number;
	tpmLimit: number;
	monthlyBudgetIdr: number;
	createdAt: number;
	updatedAt: number;
	lastUsedAt: number | null;
};

export type TKeyRepo = {
	insert: (record: TKeyRecord) => void;
	update: (record: TKeyRecord) => void;
	touch: (id: string, at: number) => void;
	findByHash: (secretHash: string) => TKeyRecord | null;
	findById: (id: string) => TKeyRecord | null;
	findByName: (name: string) => TKeyRecord | null;
	list: () => ReadonlyArray<TKeyRecord>;
};

const statusSchema = z.enum(KEY_STATUS);
const modeSchema = z.enum(PII_MODE);
const SELECT = "SELECT * FROM api_keys";

const toRecord = (row: TRow): TKeyRecord => ({
	id: text(row, "id"),
	name: text(row, "name"),
	team: text(row, "team"),
	prefix: text(row, "prefix"),
	secretHash: text(row, "secret_hash"),
	status: statusSchema.parse(text(row, "status")),
	piiMode: modeSchema.parse(text(row, "pii_mode")),
	cacheEnabled: flag(row, "cache_enabled"),
	allowedModels: json<ReadonlyArray<string>>(row, "allowed_models", []),
	rpmLimit: integer(row, "rpm_limit"),
	tpmLimit: integer(row, "tpm_limit"),
	monthlyBudgetIdr: integer(row, "monthly_budget_idr"),
	createdAt: integer(row, "created_at"),
	updatedAt: integer(row, "updated_at"),
	lastUsedAt: optionalInteger(row, "last_used_at"),
});

export const createKeyRepo = (db: TDatabase): TKeyRepo => {
	const one = (sql: string, value: string): TKeyRecord | null => {
		const row = db.prepare(sql).get(value) as TRow | undefined;
		return row === undefined ? null : toRecord(row);
	};

	return {
		insert: (record: TKeyRecord): void => {
			db.prepare(
				`INSERT INTO api_keys (id, name, team, prefix, secret_hash, status, pii_mode, cache_enabled, allowed_models,
				rpm_limit, tpm_limit, monthly_budget_idr, created_at, updated_at, last_used_at)
				VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
			).run(
				record.id,
				record.name,
				record.team,
				record.prefix,
				record.secretHash,
				record.status,
				record.piiMode,
				asFlag(record.cacheEnabled),
				JSON.stringify(record.allowedModels),
				record.rpmLimit,
				record.tpmLimit,
				record.monthlyBudgetIdr,
				record.createdAt,
				record.updatedAt,
				record.lastUsedAt,
			);
		},
		update: (record: TKeyRecord): void => {
			db.prepare(
				`UPDATE api_keys SET team = ?, status = ?, pii_mode = ?, cache_enabled = ?, allowed_models = ?,
				rpm_limit = ?, tpm_limit = ?, monthly_budget_idr = ?, updated_at = ? WHERE id = ?`,
			).run(
				record.team,
				record.status,
				record.piiMode,
				asFlag(record.cacheEnabled),
				JSON.stringify(record.allowedModels),
				record.rpmLimit,
				record.tpmLimit,
				record.monthlyBudgetIdr,
				record.updatedAt,
				record.id,
			);
		},
		touch: (id: string, at: number): void => {
			db.prepare("UPDATE api_keys SET last_used_at = ? WHERE id = ?").run(at, id);
		},
		findByHash: (secretHash: string): TKeyRecord | null => one(`${SELECT} WHERE secret_hash = ?`, secretHash),
		findById: (id: string): TKeyRecord | null => one(`${SELECT} WHERE id = ?`, id),
		findByName: (name: string): TKeyRecord | null => one(`${SELECT} WHERE name = ?`, name),
		list: (): ReadonlyArray<TKeyRecord> =>
			A.map(db.prepare(`${SELECT} ORDER BY team, name`).all() as ReadonlyArray<TRow>, toRecord),
	};
};
