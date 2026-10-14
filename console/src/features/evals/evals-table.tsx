import type { TEvalSummary } from "@lge/contracts";
import { A } from "@mobily/ts-belt";
import type { FC, KeyboardEvent, ReactElement } from "react";
import { MiniInterval } from "../../components/charts/mini-interval";
import { Badge } from "../../components/ui/badge";
import { Mono } from "../../components/ui/mono";
import { Row, Table, Td, Th } from "../../components/ui/table";
import { sharedExtent } from "../../lib/eval-view";
import { fill, formatDayTime, formatInteger, formatSigned } from "../../lib/format";
import { verdictTone } from "../../lib/tones";
import { EVALS_MESSAGE } from "../../messages/evals/message";
import { GATE_REASON_LABEL, VERDICT_LABEL } from "../../messages/labels/message";

export type TEvalsTableProps = {
	runs: ReadonlyArray<TEvalSummary>;
	activeIndex: number;
	onOpen: (index: number) => void;
	onKeyDown: (event: KeyboardEvent<HTMLElement>) => void;
};

export const EvalsTable: FC<TEvalsTableProps> = (props): ReactElement => {
	const extent = sharedExtent(props.runs);
	return (
		<Table
			label={EVALS_MESSAGE.TITLE}
			tabIndex={0}
			onKeyDown={props.onKeyDown}
			className="focus:outline-none"
		>
			<thead>
				<tr>
					<Th>{EVALS_MESSAGE.COLUMN_TIME}</Th>
					<Th>{EVALS_MESSAGE.COLUMN_DATASET}</Th>
					<Th className="hidden md:table-cell">{EVALS_MESSAGE.COLUMN_CHANGE}</Th>
					<Th className="hidden sm:table-cell">{EVALS_MESSAGE.COLUMN_DIFF}</Th>
					<Th>{EVALS_MESSAGE.COLUMN_VERDICT}</Th>
				</tr>
			</thead>
			<tbody>
				{A.mapWithIndex(props.runs, (index, run) => {
					const diff = run.comparison.diff;
					const interval = fill(EVALS_MESSAGE.INTERVAL, {
						low: formatSigned(diff.low),
						high: formatSigned(diff.high),
					});
					return (
						<Row
							key={run.id}
							interactive
							cursor={index === props.activeIndex}
							onClick={() => props.onOpen(index)}
						>
							<Td className="tabular whitespace-nowrap text-ink-2">{formatDayTime(run.createdAt)}</Td>
							<Td>
								<Mono value={run.dataset.name} className="text-ink" />
								<p className="tabular text-[11px] text-ink-3">
									{fill(EVALS_MESSAGE.CASES, { count: formatInteger(run.dataset.cases) })}
								</p>
							</Td>
							<Td className="hidden text-[12px] md:table-cell">
								<p className="text-ink-3">
									<span className="inline-block w-20">{EVALS_MESSAGE.BASELINE}</span>
									<span className="font-mono text-ink-2">{run.baseline.label}</span>
								</p>
								<p className="text-ink-3">
									<span className="inline-block w-20">{EVALS_MESSAGE.CANDIDATE}</span>
									<span className="font-mono text-ink">{run.candidate.label}</span>
								</p>
							</Td>
							<Td className="hidden sm:table-cell">
								<div className="flex items-center gap-3">
									<MiniInterval {...diff} margin={run.margin} extent={extent} label={interval} />
									<div className="tabular text-[12px]">
										<p className="font-semibold text-ink">{formatSigned(diff.mean)}</p>
										<p className="text-[11px] text-ink-3">{interval}</p>
									</div>
								</div>
							</Td>
							<Td>
								<Badge tone={verdictTone(run.verdict)}>{VERDICT_LABEL[run.verdict]}</Badge>
								<p className="mt-0.5 max-w-[16rem] text-[11px] text-ink-3">{GATE_REASON_LABEL[run.reason]}</p>
							</Td>
						</Row>
					);
				})}
			</tbody>
		</Table>
	);
};
