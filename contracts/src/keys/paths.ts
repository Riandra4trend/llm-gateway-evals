export const API_PATH = {
	HEALTH: "/health",
	METRICS: "/metrics",
	CHAT_COMPLETIONS: "/v1/chat/completions",
	MODELS: "/v1/models",
	PROMPT: "/v1/prompts/:name",
	PROMPT_PREFIX: "/v1/prompts/",
	ADMIN_OVERVIEW: "/admin/overview",
	ADMIN_KEYS: "/admin/keys",
	ADMIN_KEY: "/admin/keys/:id",
	ADMIN_KEY_REVOKE: "/admin/keys/:id/revoke",
	ADMIN_REQUESTS: "/admin/requests",
	ADMIN_REQUEST: "/admin/requests/:id",
	ADMIN_ROUTING: "/admin/routing",
	ADMIN_PII_PREVIEW: "/admin/pii/preview",
	ADMIN_PLAYGROUND: "/admin/playground",
	ADMIN_PROMPTS: "/admin/prompts",
	ADMIN_PROMPT_VERSIONS: "/admin/prompts/:name/versions",
	ADMIN_PROMPT_LABELS: "/admin/prompts/:name/labels",
	ADMIN_EVAL_RUNS: "/admin/evals/runs",
	ADMIN_EVAL_RUN: "/admin/evals/runs/:id",
} as const;

export const pathWith = (template: string, params: Readonly<Record<string, string>>): string =>
	template.replace(/:([a-zA-Z]+)/g, (whole: string, name: string): string =>
		params[name] === undefined ? whole : encodeURIComponent(params[name] ?? ""),
	);
