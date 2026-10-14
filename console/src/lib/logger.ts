export const CONSOLE_LOG_EVENT = {
	API_ERROR: "api.error",
	RENDER_ERROR: "render.error",
} as const;
export type TConsoleLogEvent = (typeof CONSOLE_LOG_EVENT)[keyof typeof CONSOLE_LOG_EVENT];

const SERVICE = "gateway-console";
const LEVEL = "warn";

export const logEvent = (event: TConsoleLogEvent, fields: Readonly<Record<string, unknown>> = {}): void => {
	console.warn(
		JSON.stringify({
			ts: new Date().toISOString(),
			level: LEVEL,
			service: SERVICE,
			version: __APP_VERSION__,
			msg: event,
			...fields,
		}),
	);
};
