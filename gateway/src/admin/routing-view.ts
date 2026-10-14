import {
	ATTEMPT_OUTCOME,
	MS_PER_HOUR,
	mapPresent,
	type TAlias,
	type TProviderHealth,
	type TRouting,
} from "@lge/contracts";
import { A } from "@mobily/ts-belt";
import type { TGatewayServices } from "../bootstrap/services";
import { percentile } from "../metering/stats";
import { SPAN_ATTR, SPAN_NAME } from "../observability/span-names";
import { integer, type TRow, text } from "../platform/sqlite";
import { priceOf } from "../policy/pricing";

type TAttemptStat = {
	providerId: string;
	outcome: string;
	durationMs: number;
};

const P95 = 0.95;
const HEALTHY_OUTCOMES: ReadonlySet<string> = new Set([ATTEMPT_OUTCOME.OK, ATTEMPT_OUTCOME.CIRCUIT_OPEN]);

const attemptStats = (services: TGatewayServices, since: number): ReadonlyArray<TAttemptStat> =>
	A.map(
		services.db
			.prepare(
				`SELECT json_extract(attributes, ?) AS provider_id, json_extract(attributes, ?) AS outcome,
				end_ms - start_ms AS duration_ms FROM spans WHERE start_ms >= ? AND name LIKE ?`,
			)
			.all(
				`$."${SPAN_ATTR.PROVIDER_ID}"`,
				`$."${SPAN_ATTR.OUTCOME}"`,
				since,
				`${SPAN_NAME.CHAT_PREFIX}%`,
			) as ReadonlyArray<TRow>,
		(row) => ({
			providerId: text(row, "provider_id"),
			outcome: text(row, "outcome"),
			durationMs: integer(row, "duration_ms"),
		}),
	);

const providerHealth = (
	services: TGatewayServices,
	stats: ReadonlyArray<TAttemptStat>,
): ReadonlyArray<TProviderHealth> =>
	mapPresent([...services.runtimes.entries()], ([id, runtime]) => {
		const config = services.providerConfigs.get(id);
		if (config === undefined) {
			return null;
		}
		const mine = A.filter(
			stats,
			(stat) => stat.providerId === id && stat.outcome !== ATTEMPT_OUTCOME.CIRCUIT_OPEN,
		);
		const snapshot = runtime.breaker.snapshot();
		return {
			id,
			kind: config.kind,
			trust: config.trust,
			state: snapshot.state,
			failureRate: snapshot.failureRate,
			windowCalls: snapshot.windowCalls,
			openedAt: snapshot.openedAt,
			nextProbeAt: snapshot.nextProbeAt,
			requests1h: A.length(mine),
			errors1h: A.length(A.filter(mine, (stat) => !HEALTHY_OUTCOMES.has(stat.outcome))),
			p95LatencyMs1h: percentile(
				mapPresent(mine, (stat) => (stat.outcome === ATTEMPT_OUTCOME.OK ? stat.durationMs : null)),
				P95,
			),
			models: A.uniq(
				A.flat(
					A.map(services.config.aliases, (alias) =>
						mapPresent(alias.chain, (target) => (target.providerId === id ? target.model : null)),
					),
				),
			),
		};
	});

const aliasView = (services: TGatewayServices): ReadonlyArray<TAlias> =>
	A.map(services.config.aliases, (alias) => ({
		alias: alias.alias,
		description: alias.description,
		defaultMaxTokens: alias.defaultMaxTokens,
		chain: A.map(alias.chain, (target) => ({
			...target,
			...priceOf(services.prices, target.providerId, target.model),
		})),
	}));

export const buildRouting = (services: TGatewayServices): TRouting => ({
	upstreamMode: services.upstreamMode,
	providers: providerHealth(services, attemptStats(services, services.clock.now() - MS_PER_HOUR)),
	aliases: aliasView(services),
});
