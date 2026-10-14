import { SPAN_STATUS, type TSpanStatus } from "@lge/contracts";
import { D } from "@mobily/ts-belt";
import type { TClock } from "../platform/clock";
import { newSpanId, newTraceId } from "../platform/ids";

export type TSpanValue = string | number | boolean;
export type TSpanAttributes = Readonly<Record<string, TSpanValue>>;

export type TSpanRecord = {
	traceId: string;
	spanId: string;
	parentSpanId: string | null;
	name: string;
	startMs: number;
	endMs: number;
	status: TSpanStatus;
	attributes: TSpanAttributes;
};

export type TActiveSpan = {
	spanId: string;
	setAttributes: (attributes: TSpanAttributes) => void;
	end: (status?: TSpanStatus) => void;
};

export type TTrace = {
	traceId: string;
	root: TActiveSpan;
	start: (name: string, parentSpanId: string | null, attributes?: TSpanAttributes) => TActiveSpan;
	record: (span: Omit<TSpanRecord, "traceId" | "spanId">) => string;
	spans: () => ReadonlyArray<TSpanRecord>;
};

const TRACEPARENT = /^00-([0-9a-f]{32})-([0-9a-f]{16})-[0-9a-f]{2}$/;
const ZERO_TRACE = "0".repeat(32);
const SAMPLED_FLAGS = "01";
const TRACEPARENT_VERSION = "00";

export const parseTraceparent = (
	header: string | undefined,
): { traceId: string; parentSpanId: string } | null => {
	const parsed = TRACEPARENT.exec(header?.trim().toLowerCase() ?? "");
	const traceId = parsed?.[1];
	const parentSpanId = parsed?.[2];
	return traceId === undefined || parentSpanId === undefined || traceId === ZERO_TRACE
		? null
		: { traceId, parentSpanId };
};

export const formatTraceparent = (traceId: string, spanId: string): string =>
	`${TRACEPARENT_VERSION}-${traceId}-${spanId}-${SAMPLED_FLAGS}`;

export const createTrace = (clock: TClock, rootName: string, traceparent?: string): TTrace => {
	const incoming = parseTraceparent(traceparent);
	const traceId = incoming?.traceId ?? newTraceId();
	const finished: Array<TSpanRecord> = [];

	const start = (
		name: string,
		parentSpanId: string | null,
		attributes: TSpanAttributes = {},
	): TActiveSpan => {
		const spanId = newSpanId();
		const startMs = clock.now();
		let current: TSpanAttributes = attributes;
		let ended = false;
		return {
			spanId,
			setAttributes: (more: TSpanAttributes): void => {
				current = D.merge(current, more);
			},
			end: (status: TSpanStatus = SPAN_STATUS.OK): void => {
				if (ended) {
					return;
				}
				ended = true;
				finished.push({
					traceId,
					spanId,
					parentSpanId,
					name,
					startMs,
					endMs: clock.now(),
					status,
					attributes: current,
				});
			},
		};
	};

	const record = (span: Omit<TSpanRecord, "traceId" | "spanId">): string => {
		const spanId = newSpanId();
		finished.push({ ...span, traceId, spanId });
		return spanId;
	};

	return {
		traceId,
		root: start(rootName, incoming?.parentSpanId ?? null),
		start,
		record,
		spans: (): ReadonlyArray<TSpanRecord> => [...finished],
	};
};
