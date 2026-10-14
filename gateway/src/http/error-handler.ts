import { ERROR_CODE } from "@lge/contracts";
import { A, D } from "@mobily/ts-belt";
import type { Context, ErrorHandler, NotFoundHandler } from "hono";
import { ZodError } from "zod";
import { issuesOf } from "../chat/chat-input";
import { errorBody, isGatewayError, statusOf } from "../platform/errors";
import { newRequestId } from "../platform/ids";
import { LOG_EVENT } from "../platform/log-events";
import type { TLogger } from "../platform/logger";
import { CONTEXT_VAR, type TAppEnv } from "./app-env";

const requestIdOf = (c: Context<TAppEnv>): string => c.get(CONTEXT_VAR.REQUEST_ID) ?? newRequestId();

export const createErrorHandler =
	(fallbackLogger: TLogger): ErrorHandler<TAppEnv> =>
	(error, c): Response => {
		const requestId = requestIdOf(c);
		if (isGatewayError(error)) {
			A.forEach(D.toPairs(error.headers as Record<string, string>), ([name, value]) => {
				c.header(name, value);
			});
			return c.json(errorBody(error.code, requestId, error.details), statusOf(error.code));
		}
		if (error instanceof ZodError) {
			return c.json(
				errorBody(ERROR_CODE.VALIDATION, requestId, issuesOf(error)),
				statusOf(ERROR_CODE.VALIDATION),
			);
		}
		(c.get(CONTEXT_VAR.LOGGER) ?? fallbackLogger).error(LOG_EVENT.HTTP_UNHANDLED_ERROR, { err: error });
		return c.json(errorBody(ERROR_CODE.INTERNAL, requestId), statusOf(ERROR_CODE.INTERNAL));
	};

export const notFoundHandler: NotFoundHandler<TAppEnv> = (c): Response =>
	c.json(errorBody(ERROR_CODE.NOT_FOUND, requestIdOf(c)), statusOf(ERROR_CODE.NOT_FOUND));
