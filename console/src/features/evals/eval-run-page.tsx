import { ArrowLeft } from "lucide-react";
import type { FC, ReactElement } from "react";
import { Link } from "react-router";
import { match } from "ts-pattern";
import { Badge } from "../../components/ui/badge";
import { PageHeader, Panel } from "../../components/ui/panel";
import { ErrorState, Skeleton } from "../../components/ui/states";
import { fill, formatDayTime, formatInteger, formatSigned } from "../../lib/format";
import { verdictTone } from "../../lib/tones";
import { VIEW, viewState } from "../../lib/view-state";
import { EVALS_MESSAGE } from "../../messages/evals/message";
import { VERDICT_LABEL } from "../../messages/labels/message";
import { ROUTE } from "../../shared/routes";
import { EvalCasesTable } from "./eval-cases-table";
import { EvalRunSummary } from "./eval-run-summary";
import { useEvalRunPage } from "./use-eval-run-page";

const MARGIN_DIGITS = 2;
const NEVER_EMPTY = (): boolean => false;

export const EvalRunPage: FC = (): ReactElement => {
	const page = useEvalRunPage();
	const view = viewState(page.report, NEVER_EMPTY);
	return (
		<>
			<Link
				to={ROUTE.EVALS}
				className="mb-3 inline-flex items-center gap-1 text-xs text-ink-2 hover:text-ink"
			>
				<ArrowLeft size={13} aria-hidden />
				{EVALS_MESSAGE.BACK}
			</Link>
			{match(view)
				.with({ kind: VIEW.ERROR }, (state) => (
					<Panel>
						<ErrorState error={state.error} onRetry={() => void page.report.refetch()} />
					</Panel>
				))
				.with({ kind: VIEW.LOADING }, { kind: VIEW.EMPTY }, () => (
					<Panel>
						<Skeleton rows={10} height={20} />
					</Panel>
				))
				.with({ kind: VIEW.READY }, (state) => (
					<>
						<PageHeader
							title={fill(EVALS_MESSAGE.DETAIL_TITLE, {
								dataset: state.data.dataset.name,
								time: formatDayTime(state.data.createdAt),
							})}
							subtitle={fill(EVALS_MESSAGE.DETAIL_SUBTITLE, {
								dataset: state.data.dataset.name,
								cases: formatInteger(state.data.dataset.cases),
								margin: formatSigned(-state.data.margin, MARGIN_DIGITS),
							})}
							actions={
								<>
									<span className="text-xs text-ink-3">
										{state.data.judge === null
											? EVALS_MESSAGE.NO_JUDGE
											: fill(EVALS_MESSAGE.JUDGE, { judge: state.data.judge })}
									</span>
									<Badge tone={verdictTone(state.data.verdict)}>{VERDICT_LABEL[state.data.verdict]}</Badge>
								</>
							}
						/>
						<EvalRunSummary report={state.data} />
						<Panel
							title={EVALS_MESSAGE.CASES_TITLE}
							subtitle={EVALS_MESSAGE.CASES_HINT}
							flush
							className="mt-4"
						>
							<EvalCasesTable
								cases={state.data.cases}
								graders={state.data.graders}
								expanded={page.expanded}
								onToggle={page.toggle}
							/>
						</Panel>
					</>
				))
				.exhaustive()}
		</>
	);
};
