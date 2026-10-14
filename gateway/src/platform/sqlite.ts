import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { A } from "@mobily/ts-belt";
import { MIGRATIONS, type TMigration } from "./migrations";

export type TDatabase = DatabaseSync;
export type TRow = Record<string, unknown>;

export const MEMORY_DATABASE = ":memory:";

const MIGRATION_TABLE = `CREATE TABLE IF NOT EXISTS schema_migrations (
	version INTEGER PRIMARY KEY,
	name TEXT NOT NULL,
	applied_at INTEGER NOT NULL
)`;

export const inTransaction = <T>(db: TDatabase, work: () => T): T => {
	db.exec("BEGIN IMMEDIATE");
	try {
		const result = work();
		db.exec("COMMIT");
		return result;
	} catch (error) {
		db.exec("ROLLBACK");
		throw error;
	}
};

export const migrate = (db: TDatabase, now: number): ReadonlyArray<TMigration> => {
	db.exec(MIGRATION_TABLE);
	const applied = new Set(
		A.map(db.prepare("SELECT version FROM schema_migrations").all() as ReadonlyArray<TRow>, (row) =>
			Number(row.version),
		),
	);
	const pending = A.filter(MIGRATIONS, (migration) => !applied.has(migration.version));
	A.forEach(pending, (migration) => {
		inTransaction(db, (): void => {
			db.exec(migration.sql);
			db.prepare("INSERT INTO schema_migrations (version, name, applied_at) VALUES (?, ?, ?)").run(
				migration.version,
				migration.name,
				now,
			);
		});
	});
	return pending;
};

export const openDatabase = (path: string, now: number): TDatabase => {
	if (path !== MEMORY_DATABASE) {
		mkdirSync(dirname(path), { recursive: true });
	}
	const db = new DatabaseSync(path);
	db.exec("PRAGMA foreign_keys = ON");
	db.exec("PRAGMA busy_timeout = 5000");
	if (path !== MEMORY_DATABASE) {
		db.exec("PRAGMA journal_mode = WAL");
	}
	migrate(db, now);
	return db;
};

export const text = (row: TRow, column: string): string => String(row[column] ?? "");

export const integer = (row: TRow, column: string): number => Number(row[column] ?? 0);

export const optionalInteger = (row: TRow, column: string): number | null =>
	row[column] === null || row[column] === undefined ? null : Number(row[column]);

export const optionalText = (row: TRow, column: string): string | null =>
	row[column] === null || row[column] === undefined ? null : String(row[column]);

export const flag = (row: TRow, column: string): boolean => Number(row[column] ?? 0) === 1;

export const json = <T>(row: TRow, column: string, fallback: T): T => {
	const raw = row[column];
	return typeof raw === "string" ? (JSON.parse(raw) as T) : fallback;
};

export const asFlag = (value: boolean): number => (value ? 1 : 0);
