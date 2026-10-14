export const QUERY_KEY = {
	HEALTH: "health",
	OVERVIEW: "overview",
	KEYS: "keys",
	REQUESTS: "requests",
	REQUEST: "request",
	ROUTING: "routing",
	EVAL_RUNS: "eval-runs",
	EVAL_RUN: "eval-run",
	PROMPTS: "prompts",
} as const;

export const REFRESH_MS = {
	OVERVIEW: 30_000,
	ROUTING: 15_000,
	HEALTH: 60_000,
} as const;

export const HTTP_METHOD = {
	POST: "POST",
	PATCH: "PATCH",
} as const;
