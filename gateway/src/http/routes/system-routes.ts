import { API_PATH, HEADER, HEALTH_STATUS, MEDIA_TYPE } from "@lge/contracts";
import { A, D } from "@mobily/ts-belt";
import { Hono } from "hono";
import type { TGatewayServices } from "../../bootstrap/services";
import { SERVICE_NAME } from "../../platform/version";
import type { TAppEnv } from "../app-env";

const databaseHealthy = (services: TGatewayServices): boolean => {
	try {
		services.db.prepare("SELECT 1 AS ok").get();
		return true;
	} catch {
		return false;
	}
};

export const systemRoutes = (services: TGatewayServices): Hono<TAppEnv> => {
	const routes = new Hono<TAppEnv>();

	routes.get(API_PATH.HEALTH, (c) => {
		const healthy = databaseHealthy(services);
		const status = healthy ? HEALTH_STATUS.OK : HEALTH_STATUS.DEGRADED;
		return c.json(
			{
				status,
				service: SERVICE_NAME,
				version: services.version,
				upstreamMode: services.upstreamMode,
				checks: {
					database: status,
					providers: D.fromPairs(
						A.map([...services.runtimes.entries()], ([id, runtime]): readonly [string, string] => [
							id,
							runtime.breaker.snapshot().state,
						]),
					),
				},
			},
			healthy ? 200 : 503,
		);
	});

	routes.get(API_PATH.METRICS, (c) => {
		A.forEach([...services.runtimes.entries()], ([id, runtime]) => {
			services.metrics.breakerState(id, runtime.breaker.snapshot().state);
		});
		return c.body(services.metrics.render(), 200, { [HEADER.CONTENT_TYPE]: MEDIA_TYPE.PROMETHEUS });
	});

	return routes;
};
