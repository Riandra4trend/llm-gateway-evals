import {
	PII_MODE,
	REQUEST_STATUS,
	type TPiiMode,
	type TRequestRow,
	type TRequestStatus,
} from "@lge/contracts";
import { z } from "zod";
import type { TPiiCounts } from "../pii/guard";
import { flag, integer, json, optionalInteger, optionalText, type TRow, text } from "../platform/sqlite";

export type TRequestRecord = {
	id: string;
	ts: number;
	keyId: string;
	alias: string;
	providerId: string | null;
	model: string | null;
	stream: boolean;
	status: TRequestStatus;
	httpStatus: number;
	errorCode: string | null;
	cacheHit: boolean;
	inputTokens: number;
	outputTokens: number;
	usageEstimated: boolean;
	costMicroIdr: number;
	latencyMs: number;
	ttftMs: number | null;
	attempts: number;
	fallback: boolean;
	piiMode: TPiiMode;
	piiCounts: TPiiCounts;
	promptPreview: string;
	responsePreview: string;
	traceId: string;
};

export type TRequestWithKey = TRequestRecord & {
	keyName: string;
	team: string;
};

const statusSchema = z.enum(REQUEST_STATUS);
const modeSchema = z.enum(PII_MODE);

export const PREVIEW_LIMIT = 2_000;

export const toRequestRecord = (row: TRow): TRequestWithKey => ({
	id: text(row, "id"),
	ts: integer(row, "ts"),
	keyId: text(row, "key_id"),
	keyName: text(row, "key_name"),
	team: text(row, "team"),
	alias: text(row, "alias"),
	providerId: optionalText(row, "provider_id"),
	model: optionalText(row, "model"),
	stream: flag(row, "stream"),
	status: statusSchema.parse(text(row, "status")),
	httpStatus: integer(row, "http_status"),
	errorCode: optionalText(row, "error_code"),
	cacheHit: flag(row, "cache_hit"),
	inputTokens: integer(row, "input_tokens"),
	outputTokens: integer(row, "output_tokens"),
	usageEstimated: flag(row, "usage_estimated"),
	costMicroIdr: integer(row, "cost_micro_idr"),
	latencyMs: integer(row, "latency_ms"),
	ttftMs: optionalInteger(row, "ttft_ms"),
	attempts: integer(row, "attempts"),
	fallback: flag(row, "fallback"),
	piiMode: modeSchema.parse(text(row, "pii_mode")),
	piiCounts: json<TPiiCounts>(row, "pii_counts", {}),
	promptPreview: text(row, "prompt_preview"),
	responsePreview: text(row, "response_preview"),
	traceId: text(row, "trace_id"),
});

export const toRequestRow = (record: TRequestWithKey): TRequestRow => ({
	id: record.id,
	ts: record.ts,
	keyId: record.keyId,
	keyName: record.keyName,
	team: record.team,
	alias: record.alias,
	providerId: record.providerId,
	model: record.model,
	stream: record.stream,
	status: record.status,
	httpStatus: record.httpStatus,
	errorCode: record.errorCode,
	cacheHit: record.cacheHit,
	inputTokens: record.inputTokens,
	outputTokens: record.outputTokens,
	usageEstimated: record.usageEstimated,
	costMicroIdr: record.costMicroIdr,
	latencyMs: record.latencyMs,
	ttftMs: record.ttftMs,
	attempts: record.attempts,
	fallback: record.fallback,
	piiMode: record.piiMode,
	piiCounts: record.piiCounts as Record<string, number>,
	traceId: record.traceId,
});
