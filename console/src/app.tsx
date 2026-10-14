import { QueryCache, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { FC, ReactElement } from "react";
import { RouterProvider } from "react-router";
import { isUnauthorized } from "./lib/api-client";
import { writeSessionToken } from "./lib/storage";
import { router } from "./router";
import { ROUTE } from "./shared/routes";

const STALE_MS = 10_000;
const MAX_RETRIES = 1;

const queryClient = new QueryClient({
	queryCache: new QueryCache({
		onError: (error: Error): void => {
			if (isUnauthorized(error)) {
				writeSessionToken(null);
				window.location.assign(ROUTE.SIGN_IN);
			}
		},
	}),
	defaultOptions: {
		queries: {
			staleTime: STALE_MS,
			refetchOnWindowFocus: false,
			retry: (failures: number, error: Error): boolean => !isUnauthorized(error) && failures < MAX_RETRIES,
		},
	},
});

export const App: FC = (): ReactElement => (
	<QueryClientProvider client={queryClient}>
		<RouterProvider router={router} />
	</QueryClientProvider>
);
