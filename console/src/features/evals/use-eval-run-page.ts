import type { TEvalReport } from "@lge/contracts";
import { A } from "@mobily/ts-belt";
import type { UseQueryResult } from "@tanstack/react-query";
import { useState } from "react";
import { useParams } from "react-router";
import { useEvalRun } from "../../hooks/use-quality";

export type TEvalRunPage = {
	report: UseQueryResult<TEvalReport>;
	expanded: ReadonlyArray<string>;
	toggle: (caseId: string) => void;
};

export const useEvalRunPage = (): TEvalRunPage => {
	const params = useParams();
	const report = useEvalRun(params.id ?? "");
	const [expanded, setExpanded] = useState<ReadonlyArray<string>>([]);
	return {
		report,
		expanded,
		toggle: (caseId: string): void =>
			setExpanded((current) =>
				A.includes(current, caseId) ? A.reject(current, (id) => id === caseId) : A.append(current, caseId),
			),
	};
};
