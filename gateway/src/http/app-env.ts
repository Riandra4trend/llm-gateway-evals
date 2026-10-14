import type { TLogger } from "../platform/logger";

export const CONTEXT_VAR = {
	REQUEST_ID: "requestId",
	STARTED_AT: "startedAt",
	LOGGER: "logger",
} as const;

export type TAppEnv = {
	Variables: {
		requestId: string;
		startedAt: number;
		logger: TLogger;
	};
};
