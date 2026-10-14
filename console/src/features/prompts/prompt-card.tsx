import { PROMPT_LABEL, type TPrompt } from "@lge/contracts";
import { A, D } from "@mobily/ts-belt";
import type { FC, ReactElement } from "react";
import { Badge } from "../../components/ui/badge";
import { cn, TONE } from "../../components/ui/cn";
import { Panel } from "../../components/ui/panel";
import { fill, formatInteger } from "../../lib/format";
import { PROMPTS_MESSAGE } from "../../messages/prompts/message";
import { MoveLabelForm } from "./move-label-form";
import { PromptVersions } from "./prompt-versions";
import { usePromptCard } from "./use-prompt-card";

export type TPromptCardProps = {
	prompt: TPrompt;
};

export const PromptCard: FC<TPromptCardProps> = (props): ReactElement => {
	const card = usePromptCard(props.prompt);
	return (
		<Panel
			title={props.prompt.name}
			subtitle={props.prompt.description}
			flush
			actions={
				<span className="tabular text-[11px] text-ink-3">
					{fill(PROMPTS_MESSAGE.VERSION_COUNT, { count: formatInteger(A.length(props.prompt.versions)) })}
				</span>
			}
		>
			<div className="flex flex-wrap items-center gap-1.5 border-b border-line px-4 py-2.5">
				<span className="mr-1 text-[11px] font-medium text-ink-3">{PROMPTS_MESSAGE.LABELS}</span>
				{A.map(D.toPairs(props.prompt.labels), ([label, version]) => (
					<Badge key={label} tone={label === PROMPT_LABEL.PRODUCTION ? TONE.PASS : TONE.INFO}>
						<span className={cn("font-mono", label === PROMPT_LABEL.PRODUCTION ? "" : "text-ink-2")}>
							{fill(PROMPTS_MESSAGE.LABEL_CHIP, { label, version })}
						</span>
					</Badge>
				))}
			</div>
			<PromptVersions card={card} />
			<MoveLabelForm card={card} name={props.prompt.name} />
		</Panel>
	);
};
