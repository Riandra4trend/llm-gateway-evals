export type TMigration = {
	version: number;
	name: string;
	sql: string;
};

const INITIAL_SCHEMA = `
CREATE TABLE api_keys (
	id TEXT PRIMARY KEY,
	name TEXT NOT NULL UNIQUE,
	team TEXT NOT NULL,
	prefix TEXT NOT NULL,
	secret_hash TEXT NOT NULL UNIQUE,
	status TEXT NOT NULL,
	pii_mode TEXT NOT NULL,
	cache_enabled INTEGER NOT NULL,
	allowed_models TEXT NOT NULL,
	rpm_limit INTEGER NOT NULL,
	tpm_limit INTEGER NOT NULL,
	monthly_budget_idr INTEGER NOT NULL,
	created_at INTEGER NOT NULL,
	updated_at INTEGER NOT NULL,
	last_used_at INTEGER
);

CREATE TABLE requests (
	id TEXT PRIMARY KEY,
	ts INTEGER NOT NULL,
	key_id TEXT NOT NULL REFERENCES api_keys (id),
	alias TEXT NOT NULL,
	provider_id TEXT,
	model TEXT,
	stream INTEGER NOT NULL,
	status TEXT NOT NULL,
	http_status INTEGER NOT NULL,
	error_code TEXT,
	cache_hit INTEGER NOT NULL,
	input_tokens INTEGER NOT NULL,
	output_tokens INTEGER NOT NULL,
	usage_estimated INTEGER NOT NULL,
	cost_micro_idr INTEGER NOT NULL,
	latency_ms INTEGER NOT NULL,
	ttft_ms INTEGER,
	attempts INTEGER NOT NULL,
	fallback INTEGER NOT NULL,
	pii_mode TEXT NOT NULL,
	pii_counts TEXT NOT NULL,
	pii_total INTEGER NOT NULL,
	prompt_preview TEXT NOT NULL,
	response_preview TEXT NOT NULL,
	trace_id TEXT NOT NULL
);
CREATE INDEX requests_ts ON requests (ts);
CREATE INDEX requests_key_ts ON requests (key_id, ts);
CREATE INDEX requests_status_ts ON requests (status, ts);

CREATE TABLE spans (
	span_id TEXT PRIMARY KEY,
	trace_id TEXT NOT NULL,
	parent_span_id TEXT,
	name TEXT NOT NULL,
	start_ms INTEGER NOT NULL,
	end_ms INTEGER NOT NULL,
	status TEXT NOT NULL,
	attributes TEXT NOT NULL
);
CREATE INDEX spans_trace ON spans (trace_id);

CREATE TABLE prompts (
	name TEXT PRIMARY KEY,
	description TEXT NOT NULL,
	created_at INTEGER NOT NULL
);

CREATE TABLE prompt_versions (
	name TEXT NOT NULL REFERENCES prompts (name),
	version INTEGER NOT NULL,
	messages TEXT NOT NULL,
	variables TEXT NOT NULL,
	note TEXT NOT NULL,
	created_at INTEGER NOT NULL,
	PRIMARY KEY (name, version)
);

CREATE TABLE prompt_labels (
	name TEXT NOT NULL,
	label TEXT NOT NULL,
	version INTEGER NOT NULL,
	updated_at INTEGER NOT NULL,
	PRIMARY KEY (name, label),
	FOREIGN KEY (name, version) REFERENCES prompt_versions (name, version)
);

CREATE TABLE eval_runs (
	id TEXT PRIMARY KEY,
	created_at INTEGER NOT NULL,
	dataset TEXT NOT NULL,
	verdict TEXT NOT NULL,
	summary TEXT NOT NULL,
	report TEXT NOT NULL
);
CREATE INDEX eval_runs_created ON eval_runs (created_at);
`;

export const MIGRATIONS: ReadonlyArray<TMigration> = [
	{ version: 1, name: "initial_schema", sql: INITIAL_SCHEMA },
];
