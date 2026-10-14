import type { ComponentType } from "react";
import { createBrowserRouter } from "react-router";
import { AppShell } from "./components/shell/app-shell";
import { SignInPage } from "./features/sign-in/sign-in-page";
import { ROUTE } from "./shared/routes";

type TLazyRoute = {
	Component: ComponentType;
};

const CATCH_ALL = "*";

export const router: ReturnType<typeof createBrowserRouter> = createBrowserRouter([
	{ path: ROUTE.SIGN_IN, element: <SignInPage /> },
	{
		element: <AppShell />,
		children: [
			{
				index: true,
				lazy: async (): Promise<TLazyRoute> => ({
					Component: (await import("./features/overview/overview-page")).OverviewPage,
				}),
			},
			{
				path: ROUTE.REQUESTS,
				lazy: async (): Promise<TLazyRoute> => ({
					Component: (await import("./features/requests/requests-page")).RequestsPage,
				}),
			},
			{
				path: ROUTE.KEYS,
				lazy: async (): Promise<TLazyRoute> => ({
					Component: (await import("./features/keys/keys-page")).KeysPage,
				}),
			},
			{
				path: ROUTE.ROUTING,
				lazy: async (): Promise<TLazyRoute> => ({
					Component: (await import("./features/routing/routing-page")).RoutingPage,
				}),
			},
			{
				path: ROUTE.EVALS,
				lazy: async (): Promise<TLazyRoute> => ({
					Component: (await import("./features/evals/evals-page")).EvalsPage,
				}),
			},
			{
				path: ROUTE.EVAL_RUN,
				lazy: async (): Promise<TLazyRoute> => ({
					Component: (await import("./features/evals/eval-run-page")).EvalRunPage,
				}),
			},
			{
				path: ROUTE.PROMPTS,
				lazy: async (): Promise<TLazyRoute> => ({
					Component: (await import("./features/prompts/prompts-page")).PromptsPage,
				}),
			},
			{
				path: ROUTE.GUARD,
				lazy: async (): Promise<TLazyRoute> => ({
					Component: (await import("./features/guard/guard-page")).GuardPage,
				}),
			},
			{
				path: CATCH_ALL,
				lazy: async (): Promise<TLazyRoute> => ({
					Component: (await import("./features/not-found/not-found-page")).NotFoundPage,
				}),
			},
		],
	},
]);
