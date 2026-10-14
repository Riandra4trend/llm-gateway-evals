import {
	API_PATH,
	ERROR_CODE,
	evalReportSchema,
	keyCreateInputSchema,
	keyUpdateInputSchema,
	PROMPT_NAME_PATTERN,
	promptLabelInputSchema,
	promptVersionInputSchema,
	RESOURCE,
	type TKeyCreated,
} from "@lge/contracts";
import { Hono } from "hono";
import { z } from "zod";
import type { TGatewayServices } from "../../bootstrap/services";
import { summaryOf } from "../../metering/eval-run-repo";
import { gatewayError } from "../../platform/errors";
import { LOG_EVENT } from "../../platform/log-events";
import { CONTEXT_VAR, type TAppEnv } from "../app-env";
import { readJsonBody } from "../middleware";

const promptName = z.string().regex(PROMPT_NAME_PATTERN);
const EVAL_RUN_LIMIT = 100;

export const adminConfigRoutes = (services: TGatewayServices): Hono<TAppEnv> => {
	const routes = new Hono<TAppEnv>();

	routes.get(API_PATH.ADMIN_KEYS, (c) => c.json({ items: services.keys.list() }));

	routes.post(API_PATH.ADMIN_KEYS, async (c) => {
		const created = services.keys.create(keyCreateInputSchema.parse(await readJsonBody(c)));
		c.get(CONTEXT_VAR.LOGGER).info(LOG_EVENT.KEY_CREATED, {
			key_id: created.record.id,
			team: created.record.team,
		});
		const body: TKeyCreated = { key: services.keys.view(created.record), secret: created.secret };
		return c.json(body, 201);
	});

	routes.patch(API_PATH.ADMIN_KEY, async (c) => {
		const updated = services.keys.update(
			c.req.param("id"),
			keyUpdateInputSchema.parse(await readJsonBody(c)),
		);
		c.get(CONTEXT_VAR.LOGGER).info(LOG_EVENT.KEY_UPDATED, { key_id: updated.id });
		return c.json(services.keys.view(updated));
	});

	routes.post(API_PATH.ADMIN_KEY_REVOKE, (c) => {
		const revoked = services.keys.revoke(c.req.param("id"));
		c.get(CONTEXT_VAR.LOGGER).info(LOG_EVENT.KEY_REVOKED, { key_id: revoked.id });
		return c.json(services.keys.view(revoked));
	});

	routes.get(API_PATH.ADMIN_PROMPTS, (c) => c.json({ items: services.prompts.list() }));

	routes.post(API_PATH.ADMIN_PROMPT_VERSIONS, async (c) => {
		const name = promptName.parse(c.req.param("name"));
		const version = services.prompts.createVersion(
			name,
			promptVersionInputSchema.parse(await readJsonBody(c)),
		);
		c.get(CONTEXT_VAR.LOGGER).info(LOG_EVENT.PROMPT_VERSION_CREATED, {
			prompt: name,
			version: version.version,
		});
		return c.json(version, 201);
	});

	routes.post(API_PATH.ADMIN_PROMPT_LABELS, async (c) => {
		const name = promptName.parse(c.req.param("name"));
		const input = promptLabelInputSchema.parse(await readJsonBody(c));
		services.prompts.setLabel(name, input.label, input.version);
		c.get(CONTEXT_VAR.LOGGER).info(LOG_EVENT.PROMPT_LABEL_MOVED, { prompt: name, ...input });
		return c.json(services.prompts.get(name));
	});

	routes.get(API_PATH.ADMIN_EVAL_RUNS, (c) => c.json({ items: services.evalRuns.list(EVAL_RUN_LIMIT) }));

	routes.post(API_PATH.ADMIN_EVAL_RUNS, async (c) => {
		const report = evalReportSchema.parse(await readJsonBody(c));
		services.evalRuns.insert(report);
		c.get(CONTEXT_VAR.LOGGER).info(LOG_EVENT.EVAL_RUN_STORED, { run_id: report.id, verdict: report.verdict });
		return c.json(summaryOf(report), 201);
	});

	routes.get(API_PATH.ADMIN_EVAL_RUN, (c) => {
		const id = c.req.param("id");
		const report = services.evalRuns.find(id);
		if (report === null) {
			throw gatewayError(ERROR_CODE.NOT_FOUND, { resource: RESOURCE.EVAL_RUN, id });
		}
		return c.json(report);
	});

	return routes;
};
