import type { TAlias, TBreakerState, TProviderHealth } from "@lge/contracts";
import { A } from "@mobily/ts-belt";
import type { FC, ReactElement } from "react";
import { Badge } from "../../components/ui/badge";
import { cn } from "../../components/ui/cn";
import { Panel } from "../../components/ui/panel";
import { fill, formatInteger } from "../../lib/format";
import { breakerTone } from "../../lib/tones";
import { BREAKER_LABEL } from "../../messages/labels/message";
import { ROUTING_MESSAGE } from "../../messages/routing/message";

export type TAliasChainsProps = {
	aliases: ReadonlyArray<TAlias>;
	providers: ReadonlyArray<TProviderHealth>;
};

const stateOf = (providers: ReadonlyArray<TProviderHealth>, id: string): TBreakerState | null =>
	A.find(providers, (provider) => provider.id === id)?.state ?? null;

export const AliasChains: FC<TAliasChainsProps> = (props): ReactElement => (
	<Panel title={ROUTING_MESSAGE.ALIASES_TITLE} subtitle={ROUTING_MESSAGE.ALIASES_HINT} flush>
		<ul className="divide-y divide-line">
			{A.map(props.aliases, (alias) => (
				<li key={alias.alias} className="px-4 py-3">
					<div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
						<p className="font-mono text-[13px] font-medium text-ink">{alias.alias}</p>
						<p className="tabular text-[11px] text-ink-3">
							{fill(ROUTING_MESSAGE.MAX_TOKENS, { value: formatInteger(alias.defaultMaxTokens) })}
						</p>
					</div>
					<p className="mt-0.5 text-xs text-ink-2">{alias.description}</p>
					<ol className="mt-2 space-y-1.5">
						{A.mapWithIndex(alias.chain, (index, target) => {
							const state = stateOf(props.providers, target.providerId);
							return (
								<li
									key={`${target.providerId}/${target.model}`}
									className="grid grid-cols-[5.5rem_minmax(0,1fr)] items-center gap-x-3 gap-y-0.5 sm:grid-cols-[5.5rem_minmax(0,1fr)_auto]"
								>
									<span className={cn("text-[11px] font-medium", index === 0 ? "text-ink" : "text-ink-3")}>
										{index === 0 ? ROUTING_MESSAGE.PRIMARY : fill(ROUTING_MESSAGE.FALLBACK, { index })}
									</span>
									<span className="min-w-0">
										<span className="block truncate font-mono text-[12px] text-ink">
											{fill(ROUTING_MESSAGE.TARGET, { provider: target.providerId, model: target.model })}
										</span>
										<span className="tabular block text-[11px] text-ink-3">
											{fill(ROUTING_MESSAGE.PRICE, {
												input: formatInteger(target.inputIdrPerMTok),
												output: formatInteger(target.outputIdrPerMTok),
											})}
										</span>
									</span>
									{state === null ? null : (
										<Badge
											tone={breakerTone(state)}
											className="col-start-2 justify-self-start sm:col-start-auto"
										>
											{BREAKER_LABEL[state]}
										</Badge>
									)}
								</li>
							);
						})}
					</ol>
				</li>
			))}
		</ul>
	</Panel>
);
