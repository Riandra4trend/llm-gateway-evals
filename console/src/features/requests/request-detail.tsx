import type { TRequestDetail } from "@lge/contracts";
import { A } from "@mobily/ts-belt";
import type { FC, ReactElement, ReactNode } from "react";
import { TraceWaterfall } from "../../components/charts/trace-waterfall";
import { MaskedText } from "../../components/ui/masked-text";
import { useScrollEnd } from "../../hooks/use-scroll-end";
import { fill } from "../../lib/format";
import { describeSpan, piiChips } from "../../lib/request-view";
import { REQUESTS_MESSAGE } from "../../messages/requests/message";
import { RequestSummary } from "./request-summary";

type TDetailSectionProps = {
	title: string;
	hint?: string;
	children: ReactNode;
};

const DetailSection: FC<TDetailSectionProps> = (props): ReactElement => (
	<section className="border-t border-line pt-4">
		<h3 className="text-xs font-semibold text-ink">{props.title}</h3>
		{props.hint === undefined ? null : <p className="mt-0.5 text-[11px] text-ink-3">{props.hint}</p>}
		<div className="mt-2">{props.children}</div>
	</section>
);

type TTextBoxProps = {
	text: string;
	empty: string;
	tail?: boolean;
};

const TextBox: FC<TTextBoxProps> = (props): ReactElement => {
	const box = useScrollEnd<HTMLDivElement>(props.tail === true, props.text);
	return props.text === "" ? (
		<p className="text-xs text-ink-3">{props.empty}</p>
	) : (
		<div ref={box} className="max-h-44 overflow-y-auto rounded-md border border-line bg-panel px-3 py-2">
			<MaskedText text={props.text} />
		</div>
	);
};

export type TRequestDetailProps = {
	detail: TRequestDetail;
};

export const RequestDetail: FC<TRequestDetailProps> = (props): ReactElement => {
	const chips = piiChips(props.detail.piiCounts);
	return (
		<div className="space-y-4">
			<RequestSummary detail={props.detail} />
			<DetailSection
				title={REQUESTS_MESSAGE.SECTION_TRACE}
				hint={fill(REQUESTS_MESSAGE.TRACE_LINE, { id: props.detail.traceId })}
			>
				{A.isEmpty(props.detail.spans) ? (
					<p className="text-xs text-ink-3">{REQUESTS_MESSAGE.NO_TRACE}</p>
				) : (
					<TraceWaterfall
						caption={REQUESTS_MESSAGE.SECTION_TRACE}
						spans={props.detail.spans}
						describe={describeSpan}
					/>
				)}
			</DetailSection>
			<DetailSection title={REQUESTS_MESSAGE.SECTION_PII}>
				{A.isEmpty(chips) ? (
					<p className="text-xs text-ink-3">{REQUESTS_MESSAGE.NO_PII}</p>
				) : (
					<ul className="flex flex-wrap gap-1.5">
						{A.map(chips, (chip) => (
							<li
								key={chip.kind}
								className="rounded-sm bg-mask px-1.5 py-0.5 font-mono text-[11px] text-on-mask"
							>
								{fill(REQUESTS_MESSAGE.PII_CHIP, { kind: chip.label, count: chip.count })}
							</li>
						))}
					</ul>
				)}
			</DetailSection>
			<DetailSection title={REQUESTS_MESSAGE.SECTION_PROMPT} hint={REQUESTS_MESSAGE.SECTION_PROMPT_HINT}>
				<TextBox text={props.detail.promptPreview} empty={REQUESTS_MESSAGE.NO_PROMPT} tail />
			</DetailSection>
			<DetailSection title={REQUESTS_MESSAGE.SECTION_RESPONSE}>
				<TextBox text={props.detail.responsePreview} empty={REQUESTS_MESSAGE.NO_RESPONSE} />
			</DetailSection>
		</div>
	);
};
