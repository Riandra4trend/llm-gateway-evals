import { OVERVIEW_WINDOW, type TOverview, type TOverviewWindow, type TRouting } from "@lge/contracts";
import type { UseQueryResult } from "@tanstack/react-query";
import { useSearchParams } from "react-router";
import { useRouting } from "../../hooks/use-config";
import { useOverview } from "../../hooks/use-traffic";
import { QUERY_PARAM } from "../../shared/routes";

export type TOverviewPage = {
	window: TOverviewWindow;
	setWindow: (window: string) => void;
	overview: UseQueryResult<TOverview>;
	routing: UseQueryResult<TRouting>;
};

export const useOverviewPage = (): TOverviewPage => {
	const [params, setParams] = useSearchParams();
	const window =
		params.get(QUERY_PARAM.WINDOW) === OVERVIEW_WINDOW.WEEK ? OVERVIEW_WINDOW.WEEK : OVERVIEW_WINDOW.DAY;
	return {
		window,
		setWindow: (next: string): void => setParams({ [QUERY_PARAM.WINDOW]: next }, { replace: true }),
		overview: useOverview(window),
		routing: useRouting(),
	};
};
