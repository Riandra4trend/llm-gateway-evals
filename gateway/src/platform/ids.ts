import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

export const ID_PREFIX = {
	REQUEST: "req_",
	KEY: "key_",
	SECRET: "lge_",
	EVAL_RUN: "run_",
	COMPLETION: "chatcmpl-",
} as const;

const HEX = "hex";
const BASE64_URL = "base64url";
const SHA256 = "sha256";
const SAFE_REQUEST_ID = /^[A-Za-z0-9._-]{8,64}$/;

export const SECRET_PREFIX_LENGTH = 12;

export const randomHex = (bytes: number): string => randomBytes(bytes).toString(HEX);

export const newRequestId = (): string => `${ID_PREFIX.REQUEST}${randomHex(10)}`;

export const newTraceId = (): string => randomHex(16);

export const newSpanId = (): string => randomHex(8);

export const newKeyId = (): string => `${ID_PREFIX.KEY}${randomHex(6)}`;

export const newKeySecret = (): string => `${ID_PREFIX.SECRET}${randomBytes(24).toString(BASE64_URL)}`;

export const newEvalRunId = (): string => `${ID_PREFIX.EVAL_RUN}${randomHex(6)}`;

export const isSafeRequestId = (value: string | undefined): value is string =>
	value !== undefined && SAFE_REQUEST_ID.test(value);

export const sha256Hex = (text: string): string => createHash(SHA256).update(text).digest(HEX);

export const constantTimeEquals = (left: string, right: string): boolean => {
	const leftHash = createHash(SHA256).update(left).digest();
	const rightHash = createHash(SHA256).update(right).digest();
	return timingSafeEqual(leftHash, rightHash);
};
