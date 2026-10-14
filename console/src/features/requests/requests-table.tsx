import type { TRequestRow } from "@lge/contracts";
import { A } from "@mobily/ts-belt";
import type { FC, KeyboardEvent, ReactElement } from "react";
import { Badge } from "../../components/ui/badge";
import { TONE } from "../../components/ui/cn";
import { Mono } from "../../components/ui/mono";
import { Row, Table, Td, Th } from "../../components/ui/table";
import { fill, formatDayTime, formatDuration, formatInteger, formatRupiahMicro } from "../../lib/format";
import { piiChips } from "../../lib/request-view";
import { statusTone } from "../../lib/tones";
import { COMMON_MESSAGE } from "../../messages/common/message";
import { REQUEST_STATUS_LABEL } from "../../messages/labels/message";
import { REQUESTS_MESSAGE } from "../../messages/requests/message";

export type TRequestsTableProps = {
	rows: ReadonlyArray<TRequestRow>;
	activeIndex: number;
	selectedId: string | null;
	onSelect: (index: number, id: string) => void;
	onKeyDown: (event: KeyboardEvent<HTMLElement>) => void;
};

const MAX_CHIPS = 2;

type TRowCellProps = {
	row: TRequestRow;
};

const RouteCell: FC<TRowCellProps> = (props): ReactElement => (
	<>
		<p className="flex items-center gap-1.5 font-mono text-[12px] text-ink">
			{props.row.alias}
			{props.row.fallback ? (
				<Badge tone={TONE.INFO} withIcon={false}>
					{REQUESTS_MESSAGE.FALLBACK}
				</Badge>
			) : null}
		</p>
		<p className="font-mono text-[11px] text-ink-3">
			{props.row.providerId === null
				? COMMON_MESSAGE.NOT_SET
				: fill(REQUESTS_MESSAGE.ROUTE_TARGET, {
						provider: props.row.providerId,
						model: props.row.model ?? "",
					})}
		</p>
	</>
);

const PiiCell: FC<TRowCellProps> = (props): ReactElement => (
	<span className="flex flex-wrap gap-1">
		{A.map(A.take(piiChips(props.row.piiCounts), MAX_CHIPS), (chip) => (
			<span key={chip.kind} className="rounded-sm bg-mask px-1 font-mono text-[10px] leading-4 text-on-mask">
				{fill(REQUESTS_MESSAGE.PII_CHIP, { kind: chip.label, count: chip.count })}
			</span>
		))}
	</span>
);

export const RequestsTable: FC<TRequestsTableProps> = (props): ReactElement => (
	<Table
		label={REQUESTS_MESSAGE.TITLE}
		tabIndex={0}
		onKeyDown={props.onKeyDown}
		className="focus:outline-none"
	>
		<thead>
			<tr>
				<Th>{REQUESTS_MESSAGE.COLUMN_TIME}</Th>
				<Th className="hidden 2xl:table-cell">{REQUESTS_MESSAGE.COLUMN_ID}</Th>
				<Th>{REQUESTS_MESSAGE.COLUMN_KEY}</Th>
				<Th className="hidden md:table-cell">{REQUESTS_MESSAGE.COLUMN_ROUTE}</Th>
				<Th>{REQUESTS_MESSAGE.COLUMN_STATUS}</Th>
				<Th className="hidden text-right lg:table-cell">{REQUESTS_MESSAGE.COLUMN_TOKENS}</Th>
				<Th className="text-right">{REQUESTS_MESSAGE.COLUMN_COST}</Th>
				<Th className="hidden text-right sm:table-cell">{REQUESTS_MESSAGE.COLUMN_LATENCY}</Th>
				<Th className="hidden lg:table-cell">{REQUESTS_MESSAGE.COLUMN_PII}</Th>
			</tr>
		</thead>
		<tbody>
			{A.mapWithIndex(props.rows, (index, row) => (
				<Row
					key={row.id}
					interactive
					active={row.id === props.selectedId}
					cursor={index === props.activeIndex}
					onClick={() => props.onSelect(index, row.id)}
				>
					<Td className="tabular whitespace-nowrap text-ink-2">{formatDayTime(row.ts)}</Td>
					<Td className="hidden 2xl:table-cell">
						<Mono value={row.id} className="text-ink-2" />
					</Td>
					<Td className="max-w-[12rem]">
						<Mono value={row.keyName} className="text-ink" truncate />
						<p className="truncate text-[11px] text-ink-3">{row.team}</p>
					</Td>
					<Td className="hidden md:table-cell">
						<RouteCell row={row} />
					</Td>
					<Td>
						<Badge tone={statusTone(row.status)}>{REQUEST_STATUS_LABEL[row.status]}</Badge>
					</Td>
					<Td className="tabular hidden whitespace-nowrap text-right text-ink-2 lg:table-cell">
						{fill(REQUESTS_MESSAGE.TOKENS_PAIR, {
							input: formatInteger(row.inputTokens),
							output: formatInteger(row.outputTokens),
						})}
					</Td>
					<Td className="tabular whitespace-nowrap text-right">{formatRupiahMicro(row.costMicroIdr)}</Td>
					<Td className="tabular hidden whitespace-nowrap text-right text-ink-2 sm:table-cell">
						{formatDuration(row.latencyMs)}
					</Td>
					<Td className="hidden lg:table-cell">
						<PiiCell row={row} />
					</Td>
				</Row>
			))}
		</tbody>
	</Table>
);
