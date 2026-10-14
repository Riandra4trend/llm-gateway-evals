import type { TRequestDetail } from "@lge/contracts";
import { A } from "@mobily/ts-belt";
import type { FC, ReactElement, ReactNode } from "react";
import { Badge } from "../../components/ui/badge";
import { cn } from "../../components/ui/cn";
import { fill, formatDuration, formatInteger, formatRupiahMicro } from "../../lib/format";
import { statusTone } from "../../lib/tones";
import { COMMON_MESSAGE } from "../../messages/common/message";
import { PII_MODE_LABEL, REQUEST_STATUS_LABEL } from "../../messages/labels/message";
import { REQUESTS_MESSAGE } from "../../messages/requests/message";

type TSummaryItem = {
	label: string;
	value: ReactNode;
	mono?: boolean;
	wide?: boolean;
};

export type TRequestSummaryProps = {
	detail: TRequestDetail;
};

const tokensText = (detail: TRequestDetail): string => {
	const tokens = fill(REQUESTS_MESSAGE.TOKENS_PAIR, {
		input: formatInteger(detail.inputTokens),
		output: formatInteger(detail.outputTokens),
	});
	return detail.usageEstimated ? fill(REQUESTS_MESSAGE.TOKENS_ESTIMATED, { tokens }) : tokens;
};

const servedBy = (detail: TRequestDetail): string =>
	detail.providerId === null
		? COMMON_MESSAGE.NOT_SET
		: fill(REQUESTS_MESSAGE.ROUTE_TARGET, { provider: detail.providerId, model: detail.model ?? "" });

const summaryItems = (detail: TRequestDetail): ReadonlyArray<TSummaryItem> => [
	{ label: REQUESTS_MESSAGE.FIELD_KEY, value: detail.keyName, mono: true },
	{ label: REQUESTS_MESSAGE.FIELD_TEAM, value: detail.team },
	{
		label: REQUESTS_MESSAGE.FIELD_STATUS,
		value: <Badge tone={statusTone(detail.status)}>{REQUEST_STATUS_LABEL[detail.status]}</Badge>,
	},
	{ label: REQUESTS_MESSAGE.FIELD_ALIAS, value: detail.alias, mono: true },
	{ label: REQUESTS_MESSAGE.FIELD_PROVIDER, value: servedBy(detail), mono: true, wide: true },
	{ label: REQUESTS_MESSAGE.FIELD_HTTP, value: String(detail.httpStatus), mono: true },
	{ label: REQUESTS_MESSAGE.FIELD_LATENCY, value: formatDuration(detail.latencyMs) },
	{ label: REQUESTS_MESSAGE.FIELD_TTFT, value: formatDuration(detail.ttftMs) },
	{ label: REQUESTS_MESSAGE.FIELD_TOKENS, value: tokensText(detail) },
	{ label: REQUESTS_MESSAGE.FIELD_COST, value: formatRupiahMicro(detail.costMicroIdr) },
	{
		label: REQUESTS_MESSAGE.FIELD_ATTEMPTS,
		value: detail.fallback
			? fill(REQUESTS_MESSAGE.ATTEMPTS_FALLBACK, { count: detail.attempts })
			: String(detail.attempts),
	},
	{
		label: REQUESTS_MESSAGE.FIELD_CACHE,
		value: detail.cacheHit ? REQUESTS_MESSAGE.CACHE_HIT : REQUESTS_MESSAGE.CACHE_MISS,
	},
	{ label: REQUESTS_MESSAGE.FIELD_MODE, value: PII_MODE_LABEL[detail.piiMode] },
	{ label: REQUESTS_MESSAGE.FIELD_ERROR, value: detail.errorCode ?? COMMON_MESSAGE.NOT_SET, mono: true },
];

export const RequestSummary: FC<TRequestSummaryProps> = (props): ReactElement => (
	<dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 sm:grid-cols-4">
		{A.map(summaryItems(props.detail), (item) => (
			<div key={item.label} className={cn("min-w-0", item.wide ? "col-span-2" : "")}>
				<dt className="text-[11px] text-ink-3">{item.label}</dt>
				<dd
					className={cn(
						"mt-0.5 truncate text-[13px] text-ink",
						item.mono ? "font-mono text-[12px]" : "tabular",
					)}
				>
					{item.value}
				</dd>
			</div>
		))}
	</dl>
);
