import { MS_PER_MINUTE } from "@lge/contracts";

export type TBucket = {
	tokens: number;
	updatedAt: number;
};

export type TBucketSpec = {
	capacity: number;
	refillPerMs: number;
};

export const perMinute = (limit: number): TBucketSpec => ({
	capacity: limit,
	refillPerMs: limit / MS_PER_MINUTE,
});

export const fullBucket = (spec: TBucketSpec, now: number): TBucket => ({
	tokens: spec.capacity,
	updatedAt: now,
});

export const refill = (bucket: TBucket, spec: TBucketSpec, now: number): TBucket => ({
	tokens: Math.min(spec.capacity, bucket.tokens + Math.max(0, now - bucket.updatedAt) * spec.refillPerMs),
	updatedAt: Math.max(now, bucket.updatedAt),
});

export const waitFor = (bucket: TBucket, spec: TBucketSpec, cost: number): number =>
	cost <= bucket.tokens ? 0 : Math.ceil((cost - bucket.tokens) / spec.refillPerMs);

export const take = (bucket: TBucket, cost: number): TBucket => ({ ...bucket, tokens: bucket.tokens - cost });

export const adjustBy = (bucket: TBucket, spec: TBucketSpec, delta: number): TBucket => ({
	...bucket,
	tokens: Math.min(spec.capacity, bucket.tokens - delta),
});
