import { API_PATH, ERROR_CODE, HEADER } from "@lge/contracts";
import type { Context, MiddlewareHandler } from "hono";
import type { TGatewayServices } from "../bootstrap/services";
import { gatewayError } from "../platform/errors";
import { constantTimeEquals, isSafeRequestId, newRequestId } from "../platform/ids";
import { LOG_EVENT } from "../platform/log-events";
import { CONTEXT_VAR, type TAppEnv } from "./app-env";

const BEARER_PREFIX = "bearer ";
const QUIET_PATHS: ReadonlySet<string> = new Set([API_PATH.HEALTH, API_PATH.METRICS]);

export const bearerToken = (header: string | undefined): string | null =>
	header?.toLowerCase().startsWith(BEARER_PREFIX) ? header.slice(BEARER_PREFIX.length).trim() || null : null;

export const requestContext =
	(services: TGatewayServices): MiddlewareHandler<TAppEnv> =>
	async (c, next): Promise<void> => {
		const incoming = c.req.header(HEADER.REQUEST_ID);
		const requestId = isSafeRequestId(incoming) ? incoming : newRequestId();
		const startedAt = services.clock.now();
		const logger = services.logger.child({ request_id: requestId });
		c.set(CONTEXT_VAR.REQUEST_ID, requestId);
		c.set(CONTEXT_VAR.STARTED_AT, startedAt);
		c.set(CONTEXT_VAR.LOGGER, logger);
		c.header(HEADER.REQUEST_ID, requestId);
		await next();
		const fields = {
			method: c.req.method,
			path: c.req.path,
			status: c.res.status,
			duration_ms: services.clock.now() - startedAt,
		};
		if (QUIET_PATHS.has(c.req.path)) {
			logger.debug(LOG_EVENT.HTTP_REQUEST, fields);
		} else {
			logger.info(LOG_EVENT.HTTP_REQUEST, fields);
		}
	};

export const requireAdmin =
	(services: TGatewayServices): MiddlewareHandler<TAppEnv> =>
	async (c, next): Promise<void> => {
		const token = bearerToken(c.req.header(HEADER.AUTHORIZATION));
		if (token === null || !constantTimeEquals(token, services.adminToken)) {
			throw gatewayError(ERROR_CODE.UNAUTHORIZED);
		}
		await next();
	};

export const BODY_ISSUE = {
	INVALID_JSON: "body_is_not_valid_json",
} as const;

export const readJsonBody = async (c: Context<TAppEnv>): Promise<unknown> => {
	const raw = await c.req.text();
	try {
		return JSON.parse(raw);
	} catch {
		throw gatewayError(ERROR_CODE.VALIDATION, [{ loc: ["body"], msg: BODY_ISSUE.INVALID_JSON }]);
	}
};
