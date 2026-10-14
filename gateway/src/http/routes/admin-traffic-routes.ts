import {
	API_PATH,
	CHAT_ROLE,
	ERROR_CODE,
	OVERVIEW_WINDOW,
	piiPreviewInputSchema,
	RESOURCE,
	requestFilterSchema,
	type TPiiPreview,
	type TRequestDetail,
} from "@lge/contracts";
import { A } from "@mobily/ts-belt";
import { Hono } from "hono";
import { z } from "zod";
import { buildRouting } from "../../admin/routing-view";
import type { TGatewayServices } from "../../bootstrap/services";
import { buildOverview } from "../../metering/overview-queries";
import { toRequestRow } from "../../metering/request-record";
import { guardMessages } from "../../pii/guard";
import { gatewayError } from "../../platform/errors";
import type { TAppEnv } from "../app-env";
import { readJsonBody } from "../middleware";

const windowSchema = z.enum(OVERVIEW_WINDOW).catch(OVERVIEW_WINDOW.DAY);
const WINDOW_QUERY = "window";

export const adminTrafficRoutes = (services: TGatewayServices): Hono<TAppEnv> => {
	const routes = new Hono<TAppEnv>();

	routes.get(API_PATH.ADMIN_OVERVIEW, (c) =>
		c.json(
			buildOverview(
				services.db,
				services.keyRepo.list(),
				windowSchema.parse(c.req.query(WINDOW_QUERY)),
				services.clock.now(),
			),
		),
	);

	routes.get(API_PATH.ADMIN_REQUESTS, (c) => {
		const page = services.requests.page(requestFilterSchema.parse(c.req.query()));
		return c.json({ items: A.map(page.items, toRequestRow), nextCursor: page.nextCursor, total: page.total });
	});

	routes.get(API_PATH.ADMIN_REQUEST, (c) => {
		const id = c.req.param("id");
		const record = services.requests.detail(id);
		if (record === null) {
			throw gatewayError(ERROR_CODE.NOT_FOUND, { resource: RESOURCE.REQUEST, id });
		}
		const detail: TRequestDetail = {
			...toRequestRow(record),
			promptPreview: record.promptPreview,
			responsePreview: record.responsePreview,
			spans: services.spans.listByTrace(record.traceId),
		};
		return c.json(detail);
	});

	routes.get(API_PATH.ADMIN_ROUTING, (c) => c.json(buildRouting(services)));

	routes.post(API_PATH.ADMIN_PII_PREVIEW, async (c) => {
		const input = piiPreviewInputSchema.parse(await readJsonBody(c));
		const outcome = guardMessages([{ role: CHAT_ROLE.USER, content: input.text }], input.mode);
		const preview: TPiiPreview = {
			mode: input.mode,
			blocked: outcome.blocked,
			output: outcome.messages[0]?.content ?? "",
			findings: A.map(outcome.findings, (finding) => ({
				kind: finding.kind,
				start: finding.start,
				end: finding.end,
				confidence: finding.confidence,
				reason: finding.reason,
				replacement: finding.replacement,
			})),
		};
		return c.json(preview);
	});

	return routes;
};
