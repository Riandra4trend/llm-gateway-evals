import { KEY_STATUS, MICRO_PER_RUPIAH, type TApiKey } from "@lge/contracts";
import { A } from "@mobily/ts-belt";
import type { FC, ReactElement } from "react";
import { KpiTile } from "../../components/ui/kpi-tile";
import { METER_WARN_AT } from "../../components/ui/meter";
import { fill, formatInteger, formatPercent, formatRupiah, formatRupiahMicro } from "../../lib/format";
import { KEYS_MESSAGE } from "../../messages/keys/message";

export type TKeysSummaryProps = {
	keys: ReadonlyArray<TApiKey>;
};

export type TKeysTotals = {
	active: number;
	revoked: number;
	spentMicro: number;
	budgetIdr: number;
	nearBudget: number;
	requests24h: number;
};

export const keysTotals = (keys: ReadonlyArray<TApiKey>): TKeysTotals => {
	const active = A.filter(keys, (key) => key.status === KEY_STATUS.ACTIVE);
	return {
		active: A.length(active),
		revoked: A.length(keys) - A.length(active),
		spentMicro: A.reduce(keys, 0, (sum, key) => sum + key.monthSpendMicroIdr),
		budgetIdr: A.reduce(active, 0, (sum, key) => sum + key.monthlyBudgetIdr),
		nearBudget: A.length(
			A.filter(
				active,
				(key) =>
					key.monthlyBudgetIdr > 0 &&
					key.monthSpendMicroIdr >= key.monthlyBudgetIdr * MICRO_PER_RUPIAH * METER_WARN_AT,
			),
		),
		requests24h: A.reduce(keys, 0, (sum, key) => sum + key.requests24h),
	};
};

const PERCENT_DIGITS = 0;

export const KeysSummary: FC<TKeysSummaryProps> = (props): ReactElement => {
	const totals = keysTotals(props.keys);
	return (
		<div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
			<KpiTile
				label={KEYS_MESSAGE.SUMMARY_ACTIVE}
				value={formatInteger(totals.active)}
				note={fill(KEYS_MESSAGE.SUMMARY_REVOKED, { count: formatInteger(totals.revoked) })}
			/>
			<KpiTile
				label={KEYS_MESSAGE.SUMMARY_SPEND}
				value={formatRupiahMicro(totals.spentMicro)}
				note={fill(KEYS_MESSAGE.SUMMARY_BUDGET, { budget: formatRupiah(totals.budgetIdr) })}
			/>
			<KpiTile
				label={KEYS_MESSAGE.SUMMARY_NEAR}
				value={formatInteger(totals.nearBudget)}
				note={fill(KEYS_MESSAGE.SUMMARY_NEAR_NOTE, { percent: formatPercent(METER_WARN_AT, PERCENT_DIGITS) })}
			/>
			<KpiTile
				label={KEYS_MESSAGE.SUMMARY_REQUESTS}
				value={formatInteger(totals.requests24h)}
				note={KEYS_MESSAGE.SUMMARY_REQUESTS_NOTE}
			/>
		</div>
	);
};
