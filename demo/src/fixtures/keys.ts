import { PII_MODE, type TKeyCreateInput } from "@lge/contracts";
import type { TRandom } from "./identities";
import { ALIAS, ALL_ALIASES, DEMO_KEY, type TDemoKey, TEAM } from "./key-names";

export * from "./key-names";

const key = (
	input: TKeyCreateInput,
	traffic: Partial<Omit<TDemoKey, "input">> & { perDay: number },
): TDemoKey => ({
	input,
	streamShare: 0,
	cacheableShare: 0,
	activeDays: [0, 8],
	burst: null,
	revokeAtEnd: false,
	...traffic,
});

export const DEMO_KEYS: ReadonlyArray<TDemoKey> = [
	key(
		{
			name: DEMO_KEY.CS_CHAT,
			team: TEAM.CUSTOMER_CARE,
			allowedModels: [ALIAS.DEFAULT, ALIAS.ECONOMY],
			rpmLimit: 300,
			tpmLimit: 200_000,
			monthlyBudgetIdr: 20_000,
			piiMode: PII_MODE.TOKENISE,
			cacheEnabled: true,
		},
		{ perDay: 240, streamShare: 0.7, cacheableShare: 0.3 },
	),
	key(
		{
			name: DEMO_KEY.CS_EMAIL,
			team: TEAM.CUSTOMER_CARE,
			allowedModels: [ALIAS.DEFAULT],
			rpmLimit: 120,
			tpmLimit: 120_000,
			monthlyBudgetIdr: 5_000,
			piiMode: PII_MODE.TOKENISE,
			cacheEnabled: false,
		},
		{ perDay: 80 },
	),
	key(
		{
			name: DEMO_KEY.RISK,
			team: TEAM.RISK,
			allowedModels: [ALIAS.LOCAL],
			rpmLimit: 60,
			tpmLimit: 80_000,
			monthlyBudgetIdr: 2_000,
			piiMode: PII_MODE.TOKENISE,
			cacheEnabled: false,
		},
		{ perDay: 60 },
	),
	key(
		{
			name: DEMO_KEY.LEGAL,
			team: TEAM.LEGAL,
			allowedModels: [ALIAS.PREMIUM],
			rpmLimit: 30,
			tpmLimit: 120_000,
			monthlyBudgetIdr: 13_500,
			piiMode: PII_MODE.REDACT,
			cacheEnabled: false,
		},
		{ perDay: 26, streamShare: 0.3 },
	),
	key(
		{
			name: DEMO_KEY.HR,
			team: TEAM.PEOPLE,
			allowedModels: [ALIAS.DEFAULT],
			rpmLimit: 60,
			tpmLimit: 60_000,
			monthlyBudgetIdr: 2_000,
			piiMode: PII_MODE.BLOCK,
			cacheEnabled: true,
		},
		{ perDay: 55, streamShare: 0.5, cacheableShare: 0.25 },
	),
	key(
		{
			name: DEMO_KEY.ENGINEERING,
			team: TEAM.ENGINEERING,
			allowedModels: [ALIAS.PREMIUM, ALIAS.DEFAULT],
			rpmLimit: 60,
			tpmLimit: 150_000,
			monthlyBudgetIdr: 7_500,
			piiMode: PII_MODE.REDACT,
			cacheEnabled: false,
		},
		{ perDay: 34, streamShare: 0.5 },
	),
	key(
		{
			name: DEMO_KEY.DATA,
			team: TEAM.DATA,
			allowedModels: [ALIAS.ECONOMY],
			rpmLimit: 30,
			tpmLimit: 40_000,
			monthlyBudgetIdr: 500,
			piiMode: PII_MODE.TOKENISE,
			cacheEnabled: true,
		},
		{ perDay: 18, cacheableShare: 1, burst: { hourWib: 2, count: 55, spacingMs: 700 } },
	),
	key(
		{
			name: DEMO_KEY.SANDBOX,
			team: TEAM.ENGINEERING,
			allowedModels: [ALIAS.PREMIUM, ALIAS.DEFAULT],
			rpmLimit: 20,
			tpmLimit: 60_000,
			monthlyBudgetIdr: 2_500,
			piiMode: PII_MODE.TOKENISE,
			cacheEnabled: false,
		},
		{ perDay: 22, streamShare: 0.4 },
	),
	key(
		{
			name: DEMO_KEY.OLD_APP,
			team: TEAM.CUSTOMER_CARE,
			allowedModels: [ALIAS.DEFAULT],
			rpmLimit: 60,
			tpmLimit: 60_000,
			monthlyBudgetIdr: 3_000,
			piiMode: PII_MODE.TOKENISE,
			cacheEnabled: false,
		},
		{ perDay: 14, activeDays: [0, 3], revokeAtEnd: true },
	),
	key(
		{
			name: DEMO_KEY.EVALS,
			team: TEAM.PLATFORM,
			allowedModels: ALL_ALIASES,
			rpmLimit: 600,
			tpmLimit: 2_000_000,
			monthlyBudgetIdr: 5_000,
			piiMode: PII_MODE.TOKENISE,
			cacheEnabled: false,
		},
		{ perDay: 0 },
	),
];

export const jitter = (random: TRandom, spread: number): number => 1 - spread + random() * spread * 2;
