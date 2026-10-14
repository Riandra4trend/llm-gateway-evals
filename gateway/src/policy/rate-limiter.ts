import { RATE_LIMIT_KIND, type TRateLimitKind } from "@lge/contracts";
import { match, P } from "ts-pattern";
import type { TClock } from "../platform/clock";
import {
	adjustBy,
	fullBucket,
	perMinute,
	refill,
	type TBucket,
	type TBucketSpec,
	take,
	waitFor,
} from "./token-bucket";

export type TRateLimits = {
	rpm: number;
	tpm: number;
};

export type TRateDecision =
	| { allowed: true; remainingRequests: number; remainingTokens: number }
	| { allowed: false; limit: TRateLimitKind; retryAfterMs: number; tooLarge: boolean };

export type TRateLimiter = {
	acquire: (keyId: string, limits: TRateLimits, tokens: number) => Promise<TRateDecision>;
	adjustTokens: (keyId: string, limits: TRateLimits, tokenDelta: number) => Promise<void>;
};

const REQUEST_SUFFIX = ":requests";
const TOKEN_SUFFIX = ":tokens";

export const createMemoryRateLimiter = (clock: TClock): TRateLimiter => {
	const buckets = new Map<string, TBucket>();

	const current = (id: string, spec: TBucketSpec, now: number): TBucket =>
		refill(buckets.get(id) ?? fullBucket(spec, now), spec, now);

	const acquire = async (keyId: string, limits: TRateLimits, tokens: number): Promise<TRateDecision> => {
		const now = clock.now();
		const requestSpec = perMinute(limits.rpm);
		const tokenSpec = perMinute(limits.tpm);
		const requestId = keyId + REQUEST_SUFFIX;
		const tokenId = keyId + TOKEN_SUFFIX;
		const requests = current(requestId, requestSpec, now);
		const tokenBucket = current(tokenId, tokenSpec, now);
		const requestWait = waitFor(requests, requestSpec, 1);
		const tokenWait = waitFor(tokenBucket, tokenSpec, tokens);
		buckets.set(requestId, requests);
		buckets.set(tokenId, tokenBucket);
		return match({ tooLarge: tokens > tokenSpec.capacity, wait: Math.max(requestWait, tokenWait) })
			.with(
				{ tooLarge: true },
				(): TRateDecision => ({
					allowed: false,
					limit: RATE_LIMIT_KIND.TOKENS,
					retryAfterMs: 0,
					tooLarge: true,
				}),
			)
			.with(
				{ wait: P.number.gt(0) },
				(state): TRateDecision => ({
					allowed: false,
					limit: requestWait >= tokenWait ? RATE_LIMIT_KIND.REQUESTS : RATE_LIMIT_KIND.TOKENS,
					retryAfterMs: state.wait,
					tooLarge: false,
				}),
			)
			.otherwise((): TRateDecision => {
				buckets.set(requestId, take(requests, 1));
				buckets.set(tokenId, take(tokenBucket, tokens));
				return {
					allowed: true,
					remainingRequests: Math.floor(requests.tokens - 1),
					remainingTokens: Math.max(0, Math.floor(tokenBucket.tokens - tokens)),
				};
			});
	};

	const adjustTokens = async (keyId: string, limits: TRateLimits, tokenDelta: number): Promise<void> => {
		const spec = perMinute(limits.tpm);
		const tokenId = keyId + TOKEN_SUFFIX;
		buckets.set(tokenId, adjustBy(current(tokenId, spec, clock.now()), spec, tokenDelta));
	};

	return { acquire, adjustTokens };
};
