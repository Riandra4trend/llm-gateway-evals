import { A } from "@mobily/ts-belt";
import { ChevronDown, ChevronRight } from "lucide-react";
import { type FC, Fragment, type ReactElement } from "react";
import { BUTTON_SIZE, BUTTON_VARIANT, Button } from "../../components/ui/button";
import { Row, Table, Td, Th } from "../../components/ui/table";
import { fill, formatDayTime } from "../../lib/format";
import { COMMON_MESSAGE } from "../../messages/common/message";
import { CHAT_ROLE_LABEL } from "../../messages/labels/message";
import { PROMPTS_MESSAGE } from "../../messages/prompts/message";
import type { TPromptCard } from "./use-prompt-card";

export type TPromptVersionsProps = {
	card: TPromptCard;
};

const COLUMNS = 5;

export const PromptVersions: FC<TPromptVersionsProps> = (props): ReactElement => (
	<Table label={PROMPTS_MESSAGE.VERSIONS}>
		<thead>
			<tr>
				<Th>{PROMPTS_MESSAGE.COLUMN_VERSION}</Th>
				<Th>{PROMPTS_MESSAGE.COLUMN_NOTE}</Th>
				<Th className="hidden md:table-cell">{PROMPTS_MESSAGE.VARIABLES}</Th>
				<Th className="hidden lg:table-cell">{PROMPTS_MESSAGE.COLUMN_CREATED}</Th>
				<Th className="text-right">
					<span className="sr-only">{PROMPTS_MESSAGE.VIEW}</span>
				</Th>
			</tr>
		</thead>
		<tbody>
			{A.map(props.card.versions, (version) => {
				const open = props.card.open === version.version;
				const labels = props.card.labelsFor(version.version);
				return (
					<Fragment key={version.version}>
						<Row>
							<Td className="whitespace-nowrap">
								<span className="font-mono text-[12px] font-medium text-ink">
									{fill(PROMPTS_MESSAGE.VERSION, { version: version.version })}
								</span>
								{A.map(labels, (label) => (
									<span
										key={label}
										className="ml-1.5 rounded-sm bg-panel-muted px-1 font-mono text-[10px] text-ink-2"
									>
										{label}
									</span>
								))}
							</Td>
							<Td className="text-ink-2">
								{version.note === "" ? PROMPTS_MESSAGE.NOTE_EMPTY : version.note}
							</Td>
							<Td className="hidden font-mono text-[11px] text-ink-2 md:table-cell">
								{A.isEmpty(version.variables)
									? PROMPTS_MESSAGE.NO_VARIABLES
									: A.join(version.variables, COMMON_MESSAGE.LIST_SEPARATOR)}
							</Td>
							<Td className="tabular hidden whitespace-nowrap text-ink-2 lg:table-cell">
								{formatDayTime(version.createdAt)}
							</Td>
							<Td className="text-right">
								<Button
									size={BUTTON_SIZE.SM}
									variant={BUTTON_VARIANT.GHOST}
									aria-expanded={open}
									icon={open ? <ChevronDown size={13} aria-hidden /> : <ChevronRight size={13} aria-hidden />}
									onClick={() => props.card.toggle(version.version)}
								>
									<span className="sr-only sm:not-sr-only">
										{open ? PROMPTS_MESSAGE.HIDE : PROMPTS_MESSAGE.VIEW}
									</span>
								</Button>
							</Td>
						</Row>
						{open ? (
							<tr>
								<td colSpan={COLUMNS} className="border-b border-line bg-panel-muted px-4 py-3">
									<ol className="space-y-2">
										{A.mapWithIndex(version.messages, (index, message) => (
											<li key={index}>
												<p className="text-[10px] font-semibold uppercase tracking-wider text-ink-3">
													{CHAT_ROLE_LABEL[message.role]}
												</p>
												<pre className="mt-0.5 whitespace-pre-wrap break-words font-mono text-xs leading-relaxed text-ink">
													{message.content}
												</pre>
											</li>
										))}
									</ol>
								</td>
							</tr>
						) : null}
					</Fragment>
				);
			})}
		</tbody>
	</Table>
);
