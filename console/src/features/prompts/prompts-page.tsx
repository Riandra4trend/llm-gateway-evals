import { A } from "@mobily/ts-belt";
import type { FC, ReactElement } from "react";
import { match } from "ts-pattern";
import { PageHeader, Panel } from "../../components/ui/panel";
import { EmptyState, ErrorState, Skeleton } from "../../components/ui/states";
import { usePrompts } from "../../hooks/use-config";
import { VIEW, viewState } from "../../lib/view-state";
import { PROMPTS_MESSAGE } from "../../messages/prompts/message";
import { PromptCard } from "./prompt-card";

export const PromptsPage: FC = (): ReactElement => {
	const prompts = usePrompts();
	const view = viewState(prompts, (data) => A.isEmpty(data.items));
	return (
		<>
			<PageHeader title={PROMPTS_MESSAGE.TITLE} subtitle={PROMPTS_MESSAGE.SUBTITLE} />
			{match(view)
				.with({ kind: VIEW.ERROR }, (state) => (
					<Panel>
						<ErrorState error={state.error} onRetry={() => void prompts.refetch()} />
					</Panel>
				))
				.with({ kind: VIEW.LOADING }, () => (
					<Panel>
						<Skeleton rows={8} height={20} />
					</Panel>
				))
				.with({ kind: VIEW.EMPTY }, () => (
					<Panel>
						<EmptyState title={PROMPTS_MESSAGE.EMPTY_TITLE} body={PROMPTS_MESSAGE.EMPTY_BODY} />
					</Panel>
				))
				.with({ kind: VIEW.READY }, (state) => (
					<div className="space-y-4">
						{A.map(state.data.items, (prompt) => (
							<PromptCard key={prompt.name} prompt={prompt} />
						))}
					</div>
				))
				.exhaustive()}
		</>
	);
};
