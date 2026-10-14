import type { TUpstreamMode } from "@lge/contracts";
import { A } from "@mobily/ts-belt";
import { createMemoryResponseCache, type TResponseCache } from "../cache/response-cache";
import { createKeyService, type TKeyService } from "../keys/key-service";
import { createEvalRunRepo, type TEvalRunRepo } from "../metering/eval-run-repo";
import { createKeyRepo, type TKeyRepo } from "../metering/key-repo";
import { createRequestRepo, type TRequestRepo } from "../metering/request-repo";
import { createSpanRepo, type TSpanRepo } from "../metering/span-repo";
import { createGatewayMetrics, type TGatewayMetrics } from "../observability/gateway-metrics";
import type { TClock } from "../platform/clock";
import { LOG_EVENT } from "../platform/log-events";
import type { TLogger } from "../platform/logger";
import type { TDatabase } from "../platform/sqlite";
import { APP_VERSION } from "../platform/version";
import { createBudgetLedger, type TBudgetLedger } from "../policy/budget-ledger";
import { createPriceTable, type TPriceTable } from "../policy/pricing";
import { createMemoryRateLimiter, type TRateLimiter } from "../policy/rate-limiter";
import { createPromptRegistry, type TPromptRegistry } from "../prompts/prompt-registry";
import type { TFetch } from "../providers/http/post";
import type { TProviderAdapter } from "../providers/provider-types";
import { buildAdapter } from "../providers/registry";
import { createCircuitBreaker } from "../routing/circuit-breaker";
import { createRouter, type TProviderRuntime, type TRouter } from "../routing/router";
import type { TAliasConfig, TGatewayConfig, TProviderConfig } from "./gateway-config";

export type TGatewayDeps = {
	config: TGatewayConfig;
	db: TDatabase;
	clock: TClock;
	logger: TLogger;
	fetch: TFetch;
	upstreamMode: TUpstreamMode;
	adminToken: string;
	env: Readonly<Record<string, string | undefined>>;
	random?: () => number;
	adapterOverrides?: ReadonlyArray<TProviderAdapter>;
	rateLimiter?: TRateLimiter;
};

export type TGatewayServices = {
	config: TGatewayConfig;
	clock: TClock;
	logger: TLogger;
	db: TDatabase;
	upstreamMode: TUpstreamMode;
	adminToken: string;
	version: string;
	metrics: TGatewayMetrics;
	keyRepo: TKeyRepo;
	keys: TKeyService;
	requests: TRequestRepo;
	spans: TSpanRepo;
	evalRuns: TEvalRunRepo;
	prompts: TPromptRegistry;
	limiter: TRateLimiter;
	ledger: TBudgetLedger;
	cache: TResponseCache;
	prices: TPriceTable;
	aliases: ReadonlyMap<string, TAliasConfig>;
	providerConfigs: ReadonlyMap<string, TProviderConfig>;
	runtimes: ReadonlyMap<string, TProviderRuntime>;
	router: TRouter;
};

export const createServices = (deps: TGatewayDeps): TGatewayServices => {
	const { config, clock, logger, db } = deps;
	const metrics = createGatewayMetrics(APP_VERSION);
	const keyRepo = createKeyRepo(db);
	const requests = createRequestRepo(db);
	const ledger = createBudgetLedger(clock, (keyId, window) => requests.monthSpend(keyId, window));
	const aliases = new Map(A.map(config.aliases, (alias): [string, TAliasConfig] => [alias.alias, alias]));
	const factory = { fetch: deps.fetch, clock, env: deps.env, overrides: deps.adapterOverrides ?? [] };
	const runtimes = new Map(
		A.map(config.providers, (provider): [string, TProviderRuntime] => [
			provider.id,
			{
				adapter: buildAdapter(provider, factory),
				breaker: createCircuitBreaker(config.breaker, clock, (from, to) => {
					metrics.breaker(provider.id, to);
					logger.warn(LOG_EVENT.BREAKER_TRANSITION, { provider: provider.id, from, to });
				}),
				timeoutMs: provider.timeoutMs,
				firstTokenTimeoutMs: provider.firstTokenTimeoutMs,
				idleTimeoutMs: provider.idleTimeoutMs,
				maxRetries: provider.maxRetries,
			},
		]),
	);
	return {
		config,
		clock,
		logger,
		db,
		upstreamMode: deps.upstreamMode,
		adminToken: deps.adminToken,
		version: APP_VERSION,
		metrics,
		keyRepo,
		keys: createKeyService({ repo: keyRepo, requests, ledger, clock, aliases: new Set(aliases.keys()) }),
		requests,
		spans: createSpanRepo(db),
		evalRuns: createEvalRunRepo(db),
		prompts: createPromptRegistry(db, clock),
		limiter: deps.rateLimiter ?? createMemoryRateLimiter(clock),
		ledger,
		cache: createMemoryResponseCache(config.cache, clock),
		prices: createPriceTable(config.prices),
		aliases,
		providerConfigs: new Map(
			A.map(config.providers, (provider): [string, TProviderConfig] => [provider.id, provider]),
		),
		runtimes,
		router: createRouter({
			clock,
			random: deps.random ?? Math.random,
			retry: config.retry,
			providers: runtimes,
			onAttempt: (record) => metrics.attempt(record.providerId, record.outcome),
		}),
	};
};
