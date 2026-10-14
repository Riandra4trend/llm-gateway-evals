import { PII_KIND, SPAN_ATTR, SPAN_NAME, type TSpan } from "@lge/contracts";
import { A, D, G } from "@mobily/ts-belt";
import { match } from "ts-pattern";
import { COMMON_MESSAGE } from "../messages/common/message";
import { OUTCOME_LABEL, PII_KIND_LABEL, PII_MODE_LABEL } from "../messages/labels/message";
import { REQUESTS_MESSAGE } from "../messages/requests/message";
import { fill, formatInteger, formatRupiahMicro } from "./format";

export type TPiiChip = {
	kind: string;
	label: string;
	count: number;
};

export const labelOf = (labels: Readonly<Record<string, string>>, value: unknown): string =>
	G.isString(value) && Object.hasOwn(labels, value)
		? (labels[value] ?? COMMON_MESSAGE.NOT_SET)
		: COMMON_MESSAGE.NOT_SET;

export const piiChips = (counts: Readonly<Record<string, number>>): ReadonlyArray<TPiiChip> =>
	A.sort(
		A.map(
			A.filter(D.toPairs(counts), ([kind, count]) => count > 0 && A.includes(D.values(PII_KIND), kind)),
			([kind, count]): TPiiChip => ({ kind, label: labelOf(PII_KIND_LABEL, kind), count }),
		),
		(left, right) => right.count - left.count,
	);

export const piiTotal = (counts: Readonly<Record<string, number>>): number =>
	A.reduce(D.values(counts), 0, (sum, count) => sum + count);

const attribute = (span: TSpan, key: string): string =>
	String(span.attributes[key] ?? COMMON_MESSAGE.NOT_SET);

const numeric = (span: TSpan, key: string): number => Number(span.attributes[key] ?? 0);

export const describeSpan = (span: TSpan): string =>
	match(span.name)
		.when(
			(name) => name.startsWith(SPAN_NAME.CHAT_PREFIX),
			() =>
				fill(REQUESTS_MESSAGE.SPAN_ATTEMPT, {
					provider: attribute(span, SPAN_ATTR.PROVIDER_ID),
					attempt: attribute(span, SPAN_ATTR.ATTEMPT),
					outcome: labelOf(OUTCOME_LABEL, span.attributes[SPAN_ATTR.OUTCOME]),
				}),
		)
		.with(SPAN_NAME.REQUEST, () =>
			fill(REQUESTS_MESSAGE.SPAN_REQUEST, {
				status: attribute(span, SPAN_ATTR.HTTP_STATUS),
				input: formatInteger(numeric(span, SPAN_ATTR.INPUT_TOKENS)),
				output: formatInteger(numeric(span, SPAN_ATTR.OUTPUT_TOKENS)),
			}),
		)
		.with(SPAN_NAME.GUARD, () =>
			fill(REQUESTS_MESSAGE.SPAN_GUARD, {
				count: formatInteger(numeric(span, SPAN_ATTR.PII_FINDINGS)),
				mode: labelOf(PII_MODE_LABEL, span.attributes[SPAN_ATTR.PII_MODE]),
			}),
		)
		.with(SPAN_NAME.POLICY, () =>
			fill(REQUESTS_MESSAGE.SPAN_POLICY, {
				cache: attribute(span, SPAN_ATTR.CACHE),
				reserved: formatRupiahMicro(numeric(span, SPAN_ATTR.RESERVED_MICRO_IDR)),
			}),
		)
		.otherwise(() => "");
