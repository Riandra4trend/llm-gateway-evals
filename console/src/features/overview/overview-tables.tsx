import type { TModelUsage, TProviderHealth } from "@lge/contracts";
import { A } from "@mobily/ts-belt";
import type { FC, ReactElement } from "react";
import { Badge } from "../../components/ui/badge";
import { Mono } from "../../components/ui/mono";
import { Panel } from "../../components/ui/panel";
import { Row, Table, Td, Th } from "../../components/ui/table";
import { fill, formatCompact, formatDuration, formatInteger, formatRupiahMicro } from "../../lib/format";
import { breakerTone } from "../../lib/tones";
import { BREAKER_LABEL } from "../../messages/labels/message";
import { OVERVIEW_MESSAGE } from "../../messages/overview/message";

const MODEL_ROWS = 6;

export type TModelTableProps = {
	models: ReadonlyArray<TModelUsage>;
};

export const ModelUsagePanel: FC<TModelTableProps> = (props): ReactElement => (
	<Panel title={OVERVIEW_MESSAGE.MODEL_TITLE} subtitle={OVERVIEW_MESSAGE.MODEL_SUBTITLE} flush>
		<Table label={OVERVIEW_MESSAGE.MODEL_TITLE}>
			<thead>
				<tr>
					<Th>{OVERVIEW_MESSAGE.COLUMN_MODEL}</Th>
					<Th className="text-right">{OVERVIEW_MESSAGE.COLUMN_REQUESTS}</Th>
					<Th className="hidden text-right sm:table-cell">{OVERVIEW_MESSAGE.COLUMN_TOKENS}</Th>
					<Th className="text-right">{OVERVIEW_MESSAGE.COLUMN_SPEND}</Th>
					<Th className="hidden text-right md:table-cell">{OVERVIEW_MESSAGE.COLUMN_P95}</Th>
				</tr>
			</thead>
			<tbody>
				{A.map(A.take(props.models, MODEL_ROWS), (model) => (
					<Row key={`${model.providerId}/${model.model}`}>
						<Td className="whitespace-nowrap">
							<Mono value={model.model} className="text-ink" />
							<p className="font-mono text-[10px] text-ink-3">{model.providerId}</p>
						</Td>
						<Td className="tabular whitespace-nowrap text-right">{formatInteger(model.requests)}</Td>
						<Td className="tabular hidden whitespace-nowrap text-right text-ink-2 sm:table-cell">
							{formatCompact(model.inputTokens)} / {formatCompact(model.outputTokens)}
						</Td>
						<Td className="tabular whitespace-nowrap text-right">{formatRupiahMicro(model.spendMicroIdr)}</Td>
						<Td className="tabular hidden whitespace-nowrap text-right text-ink-2 md:table-cell">
							{formatDuration(model.p95LatencyMs)}
						</Td>
					</Row>
				))}
			</tbody>
		</Table>
	</Panel>
);

export type TProviderListProps = {
	providers: ReadonlyArray<TProviderHealth>;
};

export const ProviderHealthPanel: FC<TProviderListProps> = (props): ReactElement => (
	<Panel title={OVERVIEW_MESSAGE.PROVIDER_TITLE} subtitle={OVERVIEW_MESSAGE.PROVIDER_SUBTITLE} flush>
		<ul className="divide-y divide-line">
			{A.map(props.providers, (provider) => (
				<li key={provider.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
					<div className="min-w-0">
						<Mono value={provider.id} className="text-ink" />
						<p className="tabular text-[11px] text-ink-3">
							{fill(OVERVIEW_MESSAGE.PROVIDER_ACTIVITY, {
								attempts: formatInteger(provider.requests1h),
								errors: formatInteger(provider.errors1h),
							})}
						</p>
					</div>
					<Badge tone={breakerTone(provider.state)}>{BREAKER_LABEL[provider.state]}</Badge>
				</li>
			))}
		</ul>
	</Panel>
);
