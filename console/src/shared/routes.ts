export const ROUTE = {
	SIGN_IN: "/sign-in",
	OVERVIEW: "/",
	REQUESTS: "/requests",
	KEYS: "/keys",
	ROUTING: "/routing",
	EVALS: "/evals",
	EVAL_RUN: "/evals/:id",
	PROMPTS: "/prompts",
	GUARD: "/guard",
} as const;
export type TRoute = (typeof ROUTE)[keyof typeof ROUTE];

export const evalRunPath = (id: string): string => `${ROUTE.EVALS}/${encodeURIComponent(id)}`;

export const QUERY_PARAM = {
	REQUEST: "request",
	STATUS: "status",
	KEY: "key",
	PII: "pii",
	SEARCH: "q",
	WINDOW: "window",
} as const;

export const STORAGE_KEY = {
	THEME: "lge.theme",
	SESSION: "lge.admin-token",
} as const;

export const THEME = {
	LIGHT: "light",
	DARK: "dark",
} as const;
export type TTheme = (typeof THEME)[keyof typeof THEME];

export const SHORTCUT = {
	PREFIX: "g",
	OVERVIEW: "o",
	REQUESTS: "r",
	KEYS: "k",
	ROUTING: "p",
	EVALS: "e",
	PROMPTS: "m",
	GUARD: "d",
	SEARCH: "/",
	THEME: "t",
	HELP: "?",
	DOWN: "j",
	UP: "k",
} as const;

export const KEYBOARD = {
	ARROW_DOWN: "ArrowDown",
	ARROW_UP: "ArrowUp",
	ENTER: "Enter",
	ESCAPE: "Escape",
} as const;

export const DOM_EVENT = {
	KEYDOWN: "keydown",
	RESIZE: "resize",
} as const;
