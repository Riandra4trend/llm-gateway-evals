import { MICRO_PER_RUPIAH, type TOverviewKpis } from "@lge/contracts";
import type { FC, ReactElement } from "react";
import { KpiTile } from "../../components/ui/kpi-tile";
import { Meter } from "../../components/ui/meter";
import {
	fill,
	formatCompact,
	formatDuration,
	formatPercent,
	formatRupiah,
	formatRupiahMicro,
} from "../../lib/format";
import { OVERVIEW_MESSAGE } from "../../messages/overview/message";

export type TKpiRowProps = {
	kpis: TOverviewKpis;
};

export const KpiRow: FC<TKpiRowProps> = (props): ReactElement => {
	const kpis = props.kpis;
	const budgetRatio =
		kpis.monthBudgetIdr === 0 ? 0 : kpis.monthSpendMicroIdr / MICRO_PER_RUPIAH / kpis.monthBudgetIdr;
	return (
		<div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
			<KpiTile
				label={OVERVIEW_MESSAGE.KPI_REQUESTS}
				value={formatCompact(kpis.requests)}
				note={fill(OVERVIEW_MESSAGE.KPI_REFUSED, { count: formatCompact(kpis.policyRejections) })}
			/>
			<KpiTile
				label={OVERVIEW_MESSAGE.KPI_ERROR_RATE}
				value={formatPercent(kpis.errorRate, 2)}
				note={fill(OVERVIEW_MESSAGE.KPI_FALLBACK, { rate: formatPercent(kpis.fallbackRate) })}
			/>
			<KpiTile
				label={OVERVIEW_MESSAGE.KPI_P95}
				value={formatDuration(kpis.p95LatencyMs)}
				note={fill(OVERVIEW_MESSAGE.KPI_P50, { value: formatDuration(kpis.p50LatencyMs) })}
			/>
			<KpiTile
				label={OVERVIEW_MESSAGE.KPI_TTFT}
				value={formatDuration(kpis.p95TtftMs)}
				note={OVERVIEW_MESSAGE.KPI_STREAMS}
			/>
			<KpiTile
				label={OVERVIEW_MESSAGE.KPI_CACHE}
				value={formatPercent(kpis.cacheHitRate)}
				note={fill(OVERVIEW_MESSAGE.KPI_PII_COUNT, { count: formatCompact(kpis.piiDetections) })}
			/>
			<KpiTile
				label={OVERVIEW_MESSAGE.KPI_SPEND}
				value={formatRupiahMicro(kpis.monthSpendMicroIdr)}
				note={fill(OVERVIEW_MESSAGE.KPI_BUDGET_OF, { budget: formatRupiah(kpis.monthBudgetIdr) })}
			>
				<Meter ratio={budgetRatio} label={OVERVIEW_MESSAGE.KPI_SPEND} className="mt-2" />
			</KpiTile>
		</div>
	);
};
