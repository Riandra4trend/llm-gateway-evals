import type { TAlias } from "@lge/contracts";
import { A } from "@mobily/ts-belt";
import { ArrowUpRight, Sparkles } from "lucide-react";
import type { FC, ReactElement } from "react";
import { Link } from "react-router";
import { BUTTON_VARIANT, Button } from "../../components/ui/button";
import { Field, Select, TextArea } from "../../components/ui/field";
import { Panel } from "../../components/ui/panel";
import { EApiError, errorCopy } from "../../lib/api-client";
import { fill, formatRupiahMicro } from "../../lib/format";
import { ROUTING_MESSAGE } from "../../messages/routing/message";
import { QUERY_PARAM, ROUTE } from "../../shared/routes";
import type { TRoutingPage } from "./use-routing-page";

export type TTestRequestPanelProps = {
	page: TRoutingPage;
	aliases: ReadonlyArray<TAlias>;
};

const FIELD_ID = {
	ALIAS: "test-alias",
	MESSAGE: "test-message",
} as const;

const MESSAGE_ROWS = 4;

const TestResult: FC<TTestRequestPanelProps> = (props): ReactElement => {
	const result = props.page.playground.data;
	const error = props.page.playground.error;
	if (error !== null) {
		return (
			<div role="alert" className="rounded-md bg-fail-soft px-3 py-2 text-xs text-fail-ink">
				<p className="font-mono">
					{fill(ROUTING_MESSAGE.TEST_ERROR, {
						code: error instanceof EApiError ? error.code : error.message,
					})}
				</p>
				<p className="mt-1">{errorCopy(error)}</p>
			</div>
		);
	}
	return result === undefined ? (
		<p className="text-xs text-ink-3">{ROUTING_MESSAGE.TEST_EMPTY}</p>
	) : (
		<div className="space-y-2">
			<p className="text-xs font-medium text-ink">
				{fill(ROUTING_MESSAGE.TEST_SERVED_BY, { provider: result.providerId, model: result.model })}
			</p>
			<p className="tabular text-[11px] text-ink-3">
				{fill(ROUTING_MESSAGE.TEST_STATS, {
					attempts:
						result.attempts === 1
							? ROUTING_MESSAGE.ATTEMPT_ONE
							: fill(ROUTING_MESSAGE.ATTEMPT_MANY, { count: result.attempts }),
					cost: formatRupiahMicro(result.costMicroIdr),
					id: result.requestId,
				})}
			</p>
			<p className="whitespace-pre-wrap rounded-md border border-line bg-panel px-3 py-2 text-[13px] leading-relaxed text-ink">
				{result.answer}
			</p>
			<Link
				to={`${ROUTE.REQUESTS}?${QUERY_PARAM.REQUEST}=${encodeURIComponent(result.requestId)}`}
				className="inline-flex items-center gap-1 text-xs font-medium text-accent-ink hover:underline"
			>
				{ROUTING_MESSAGE.TEST_OPEN_TRACE}
				<ArrowUpRight size={13} aria-hidden />
			</Link>
		</div>
	);
};

export const TestRequestPanel: FC<TTestRequestPanelProps> = (props): ReactElement => (
	<Panel title={ROUTING_MESSAGE.TEST_TITLE} subtitle={ROUTING_MESSAGE.TEST_HINT}>
		<form
			className="space-y-3"
			onSubmit={(event) => {
				event.preventDefault();
				props.page.send();
			}}
		>
			<Field label={ROUTING_MESSAGE.TEST_ALIAS} htmlFor={FIELD_ID.ALIAS}>
				<Select
					id={FIELD_ID.ALIAS}
					className="font-mono text-[12px]"
					value={props.page.alias}
					onChange={(event) => props.page.setAlias(event.target.value)}
				>
					{A.map(props.aliases, (alias) => (
						<option key={alias.alias} value={alias.alias}>
							{alias.alias}
						</option>
					))}
				</Select>
			</Field>
			<Field label={ROUTING_MESSAGE.TEST_MESSAGE} htmlFor={FIELD_ID.MESSAGE}>
				<TextArea
					id={FIELD_ID.MESSAGE}
					rows={MESSAGE_ROWS}
					value={props.page.message}
					onChange={(event) => props.page.setMessage(event.target.value)}
				/>
			</Field>
			<Button
				type="submit"
				variant={BUTTON_VARIANT.ACCENT}
				icon={<Sparkles size={14} aria-hidden />}
				disabled={props.page.playground.isPending}
			>
				{props.page.playground.isPending ? ROUTING_MESSAGE.TEST_SENDING : ROUTING_MESSAGE.TEST_SEND}
			</Button>
		</form>
		<div className="mt-4 border-t border-line pt-4">
			<TestResult page={props.page} aliases={props.aliases} />
		</div>
	</Panel>
);
