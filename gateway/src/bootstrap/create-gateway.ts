import type { Hono } from "hono";
import { createApp } from "../http/app";
import type { TAppEnv } from "../http/app-env";
import { createServices, type TGatewayDeps, type TGatewayServices } from "./services";

export type TGateway = {
	app: Hono<TAppEnv>;
	services: TGatewayServices;
	fetch: (url: string, init: RequestInit) => Promise<Response>;
};

const LOCAL_ORIGIN = "http://gateway.local";

export const createGateway = (deps: TGatewayDeps): TGateway => {
	const services = createServices(deps);
	const app = createApp(services);
	const fetch = async (url: string, init: RequestInit): Promise<Response> =>
		app.fetch(new Request(new URL(url, LOCAL_ORIGIN), init));
	return { app, services, fetch };
};
