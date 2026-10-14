import type { TKeyCreateInput } from "@lge/contracts";

export type TDemoBurst = {
	hourWib: number;
	count: number;
	spacingMs: number;
};

export type TDemoKey = {
	input: TKeyCreateInput;
	perDay: number;
	streamShare: number;
	cacheableShare: number;
	activeDays: readonly [number, number];
	burst: TDemoBurst | null;
	revokeAtEnd: boolean;
};

export const DEMO_KEY = {
	CS_CHAT: "cs-chat-assistant",
	CS_EMAIL: "cs-email-drafter",
	RISK: "risk-ktp-screening",
	LEGAL: "legal-contract-summary",
	HR: "hr-helpdesk-bot",
	ENGINEERING: "eng-code-review",
	DATA: "data-batch-tagging",
	SANDBOX: "sandbox-intern",
	OLD_APP: "old-mobile-app",
	EVALS: "evals-ci",
} as const;

export const ALIAS = {
	DEFAULT: "chat-default",
	PREMIUM: "chat-premium",
	ECONOMY: "chat-economy",
	LOCAL: "local-private",
	JUDGE: "judge",
} as const;

export const TEAM = {
	CUSTOMER_CARE: "Customer Care",
	RISK: "Risk & Fraud",
	LEGAL: "Legal",
	PEOPLE: "People Ops",
	ENGINEERING: "Engineering",
	DATA: "Data & Analytics",
	PLATFORM: "Platform",
} as const;

export const EVAL_KEY = DEMO_KEY.EVALS;
export const ALL_ALIASES: ReadonlyArray<string> = [
	ALIAS.DEFAULT,
	ALIAS.PREMIUM,
	ALIAS.ECONOMY,
	ALIAS.LOCAL,
	ALIAS.JUDGE,
];
