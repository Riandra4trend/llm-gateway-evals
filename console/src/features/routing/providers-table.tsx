import { BREAKER_STATE, type TProviderHealth } from "@lge/contracts";
import { A } from "@mobily/ts-belt";
import type { FC, ReactElement } from "react";
import { match } from "ts-pattern";
import { Badge } from "../../components/ui/badge";
import { Mono } from "../../components/ui/mono";
import { Row, Table, Td, Th } from "../../components/ui/table";
import { fill, formatClock, formatDuration, formatInteger, formatPercent } from "../../lib/format";
import { breakerTone } from "../../lib/tones";
import { COMMON_MESSAGE } from "../../messages/common/message";
import { BREAKER_LABEL, PROVIDER_KIND_LABEL, TRUST_LABEL } from "../../messages/labels/message";
import { ROUTING_MESSAGE } from "../../messages/routing/message";

export type TProvidersTableProps = {
	providers: ReadonlyArray<TProviderHealth>;
	now: number;
};

const breakerNote = (provider: TProviderHealth, now: number): string =>
	match(provider)
		.with({ state: BREAKER_STATE.CLOSED }, () => "")
		.when(
			(open) => open.nextProbeAt !== null && open.nextProbeAt <= now,
			() => ROUTING_MESSAGE.PROBE_NOW,
		)
		.when(
			(open) => open.nextProbeAt !== null,
			(open) => fill(ROUTING_MESSAGE.NEXT_PROBE, { time: formatClock(open.nextProbeAt ?? now) }),
		)
		.otherwise(() => "");

export const ProvidersTable: FC<TProvidersTableProps> = (props): ReactElement => (
	<Table label={ROUTING_MESSAGE.PROVIDERS_TITLE}>
		<thead>
			<tr>
				<Th>{ROUTING_MESSAGE.COLUMN_PROVIDER}</Th>
				<Th className="hidden md:table-cell">{ROUTING_MESSAGE.COLUMN_PROTOCOL}</Th>
				<Th className="hidden lg:table-cell">{ROUTING_MESSAGE.COLUMN_HOSTING}</Th>
				<Th>{ROUTING_MESSAGE.COLUMN_STATE}</Th>
				<Th className="hidden sm:table-cell">{ROUTING_MESSAGE.COLUMN_FAILURE}</Th>
				<Th className="text-right">{ROUTING_MESSAGE.COLUMN_ATTEMPTS}</Th>
				<Th className="hidden text-right sm:table-cell">{ROUTING_MESSAGE.COLUMN_ERRORS}</Th>
				<Th className="hidden text-right md:table-cell">{ROUTING_MESSAGE.COLUMN_P95}</Th>
			</tr>
		</thead>
		<tbody>
			{A.map(props.providers, (provider) => (
				<Row key={provider.id}>
					<Td>
						<Mono value={provider.id} className="text-ink" />
						<p className="font-mono text-[11px] text-ink-3">
							{A.join(provider.models, COMMON_MESSAGE.LIST_SEPARATOR)}
						</p>
					</Td>
					<Td className="hidden text-ink-2 md:table-cell">{PROVIDER_KIND_LABEL[provider.kind]}</Td>
					<Td className="hidden text-ink-2 lg:table-cell">{TRUST_LABEL[provider.trust]}</Td>
					<Td className="whitespace-nowrap">
						<Badge tone={breakerTone(provider.state)}>{BREAKER_LABEL[provider.state]}</Badge>
						<p className="tabular mt-0.5 text-[11px] text-ink-3">{breakerNote(provider, props.now)}</p>
					</Td>
					<Td className="tabular hidden whitespace-nowrap text-ink-2 sm:table-cell">
						{provider.windowCalls === 0
							? ROUTING_MESSAGE.WINDOW_EMPTY
							: fill(ROUTING_MESSAGE.FAILURE_OF, {
									rate: formatPercent(provider.failureRate, 0),
									count: formatInteger(provider.windowCalls),
								})}
					</Td>
					<Td className="tabular text-right">{formatInteger(provider.requests1h)}</Td>
					<Td className="tabular hidden text-right sm:table-cell">{formatInteger(provider.errors1h)}</Td>
					<Td className="tabular hidden whitespace-nowrap text-right text-ink-2 md:table-cell">
						{formatDuration(provider.p95LatencyMs1h)}
					</Td>
				</Row>
			))}
		</tbody>
	</Table>
);
