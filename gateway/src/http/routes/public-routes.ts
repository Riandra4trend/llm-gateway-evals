import { API_PATH, HEADER, mapPresent, OPENAI_OBJECT } from "@lge/contracts";
import { Hono } from "hono";
import type { TGatewayServices } from "../../bootstrap/services";
import { handleChat } from "../../chat/handle-chat";
import type { TAppEnv } from "../app-env";
import { bearerToken } from "../middleware";

const OWNER = "llm-gateway";
const PROMPT_QUERY = { LABEL: "label", VERSION: "version" } as const;

export const publicRoutes = (services: TGatewayServices): Hono<TAppEnv> => {
	const routes = new Hono<TAppEnv>();

	routes.post(API_PATH.CHAT_COMPLETIONS, (c) => handleChat(c, services));

	routes.get(API_PATH.MODELS, (c) => {
		const key = services.keys.authenticate(bearerToken(c.req.header(HEADER.AUTHORIZATION)));
		return c.json({
			object: OPENAI_OBJECT.LIST,
			data: mapPresent(key.allowedModels, (alias) =>
				services.aliases.has(alias)
					? { id: alias, object: OPENAI_OBJECT.MODEL, created: 0, owned_by: OWNER }
					: null,
			),
		});
	});

	routes.get(API_PATH.PROMPT, (c) => {
		services.keys.authenticate(bearerToken(c.req.header(HEADER.AUTHORIZATION)));
		const version = c.req.query(PROMPT_QUERY.VERSION);
		return c.json(
			services.prompts.resolve({
				name: c.req.param("name"),
				label: c.req.query(PROMPT_QUERY.LABEL),
				version: version === undefined ? undefined : Number(version),
			}),
		);
	});

	return routes;
};
