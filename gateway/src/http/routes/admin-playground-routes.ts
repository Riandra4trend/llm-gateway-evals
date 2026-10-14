import { API_PATH, CHAT_ROLE, PII_MODE, playgroundInputSchema, type TKeyCreateInput } from "@lge/contracts";
import { A } from "@mobily/ts-belt";
import { Hono } from "hono";
import type { TGatewayServices } from "../../bootstrap/services";
import { chatContext, executeChat } from "../../chat/handle-chat";
import type { TAppEnv } from "../app-env";
import { readJsonBody } from "../middleware";

export const PLAYGROUND_KEY = {
	NAME: "console-playground",
	TEAM: "Platform",
	RPM: 30,
	TPM: 100_000,
	BUDGET_IDR: 10_000,
	TEMPERATURE: 0.3,
} as const;

const playgroundKey = (services: TGatewayServices): TKeyCreateInput => ({
	name: PLAYGROUND_KEY.NAME,
	team: PLAYGROUND_KEY.TEAM,
	allowedModels: A.map(services.config.aliases, (alias) => alias.alias),
	rpmLimit: PLAYGROUND_KEY.RPM,
	tpmLimit: PLAYGROUND_KEY.TPM,
	monthlyBudgetIdr: PLAYGROUND_KEY.BUDGET_IDR,
	piiMode: PII_MODE.TOKENISE,
	cacheEnabled: false,
});

export const adminPlaygroundRoutes = (services: TGatewayServices): Hono<TAppEnv> => {
	const routes = new Hono<TAppEnv>();
	routes.post(API_PATH.ADMIN_PLAYGROUND, async (c) => {
		const input = playgroundInputSchema.parse(await readJsonBody(c));
		const key = services.keys.ensureSystemKey(playgroundKey(services));
		return executeChat(c, services, chatContext(c, services, key), {
			model: input.alias,
			messages: [{ role: CHAT_ROLE.USER, content: input.message }],
			temperature: PLAYGROUND_KEY.TEMPERATURE,
		});
	});
	return routes;
};
