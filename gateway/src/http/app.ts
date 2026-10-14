import { Hono } from "hono";
import type { TGatewayServices } from "../bootstrap/services";
import type { TAppEnv } from "./app-env";
import { createErrorHandler, notFoundHandler } from "./error-handler";
import { requestContext, requireAdmin } from "./middleware";
import { adminConfigRoutes } from "./routes/admin-config-routes";
import { adminPlaygroundRoutes } from "./routes/admin-playground-routes";
import { adminTrafficRoutes } from "./routes/admin-traffic-routes";
import { publicRoutes } from "./routes/public-routes";
import { systemRoutes } from "./routes/system-routes";

const ROOT = "/";
const ADMIN_SCOPE = "/admin/*";

export const createApp = (services: TGatewayServices): Hono<TAppEnv> => {
	const app = new Hono<TAppEnv>();
	app.use(requestContext(services));
	app.use(ADMIN_SCOPE, requireAdmin(services));
	app.route(ROOT, systemRoutes(services));
	app.route(ROOT, publicRoutes(services));
	app.route(ROOT, adminTrafficRoutes(services));
	app.route(ROOT, adminConfigRoutes(services));
	app.route(ROOT, adminPlaygroundRoutes(services));
	app.onError(createErrorHandler(services.logger));
	app.notFound(notFoundHandler);
	return app;
};
