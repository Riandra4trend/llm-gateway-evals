import type { TEvalRunList } from "@lge/contracts";
import { A, G } from "@mobily/ts-belt";
import type { UseQueryResult } from "@tanstack/react-query";
import { useNavigate } from "react-router";
import { type TRowNavigation, useRowNavigation } from "../../hooks/use-keyboard";
import { useEvalRuns } from "../../hooks/use-quality";
import { evalRunPath } from "../../shared/routes";

export type TEvalsPage = {
	runs: UseQueryResult<TEvalRunList>;
	open: (index: number) => void;
	navigation: TRowNavigation;
};

export const useEvalsPage = (): TEvalsPage => {
	const runs = useEvalRuns();
	const navigate = useNavigate();
	const items = runs.data?.items ?? [];
	const open = (index: number): void => {
		const run = A.get(items, index);
		if (G.isNotNullable(run)) {
			void navigate(evalRunPath(run.id));
		}
	};
	return { runs, open, navigation: useRowNavigation(A.length(items), open) };
};
