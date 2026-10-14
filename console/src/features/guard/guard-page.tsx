import { A } from "@mobily/ts-belt";
import { ShieldAlert, ShieldCheck } from "lucide-react";
import type { FC, ReactElement } from "react";
import { match } from "ts-pattern";
import { BUTTON_SIZE, BUTTON_VARIANT, Button } from "../../components/ui/button";
import { cn } from "../../components/ui/cn";
import { TextArea } from "../../components/ui/field";
import { MaskedText } from "../../components/ui/masked-text";
import { PageHeader, Panel } from "../../components/ui/panel";
import { Segmented } from "../../components/ui/segmented";
import { ErrorState, Skeleton } from "../../components/ui/states";
import { PII_MODE_OPTIONS } from "../../lib/pii-modes";
import { VIEW, viewState } from "../../lib/view-state";
import { GUARD_MESSAGE } from "../../messages/guard/message";
import { PII_MODE_HINT } from "../../messages/labels/message";
import { GuardFindings } from "./guard-findings";
import { GuardRules } from "./guard-rules";
import { useGuardPage } from "./use-guard-page";

const INPUT_ID = "guard-input";
const INPUT_ROWS = 9;
const NEVER_EMPTY = (): boolean => false;

export const GuardPage: FC = (): ReactElement => {
	const page = useGuardPage();
	const view = viewState(page.preview, NEVER_EMPTY);
	return (
		<>
			<PageHeader title={GUARD_MESSAGE.TITLE} subtitle={GUARD_MESSAGE.SUBTITLE} />
			<div className="grid gap-4 xl:grid-cols-2">
				<Panel
					title={GUARD_MESSAGE.INPUT}
					actions={
						<div className="flex gap-1">
							<Button size={BUTTON_SIZE.SM} variant={BUTTON_VARIANT.GHOST} onClick={page.loadSample}>
								{GUARD_MESSAGE.SAMPLE}
							</Button>
							<Button size={BUTTON_SIZE.SM} variant={BUTTON_VARIANT.GHOST} onClick={page.clear}>
								{GUARD_MESSAGE.CLEAR}
							</Button>
						</div>
					}
				>
					<label htmlFor={INPUT_ID} className="sr-only">
						{GUARD_MESSAGE.INPUT}
					</label>
					<TextArea
						id={INPUT_ID}
						rows={INPUT_ROWS}
						value={page.text}
						onChange={(event) => page.setText(event.target.value)}
					/>
					<div className="mt-3 flex flex-wrap items-center gap-3">
						<Segmented
							label={GUARD_MESSAGE.MODE}
							value={page.mode}
							options={PII_MODE_OPTIONS}
							onChange={page.setMode}
						/>
						<p className="text-[11px] text-ink-3">{PII_MODE_HINT[page.mode]}</p>
					</div>
				</Panel>
				<Panel title={GUARD_MESSAGE.OUTPUT}>
					{match(view)
						.with({ kind: VIEW.ERROR }, (state) => (
							<ErrorState error={state.error} onRetry={() => void page.preview.refetch()} />
						))
						.with({ kind: VIEW.LOADING }, { kind: VIEW.EMPTY }, () => <Skeleton rows={6} />)
						.with({ kind: VIEW.READY }, (state) => (
							<div className={cn("space-y-3 transition-opacity", state.stale ? "opacity-60" : "")}>
								{match(state.data)
									.with({ blocked: true }, () => (
										<p
											role="status"
											className="flex items-start gap-2 rounded-md bg-warn-soft px-3 py-2 text-xs text-warn-ink"
										>
											<ShieldAlert size={14} className="mt-px shrink-0" aria-hidden />
											{GUARD_MESSAGE.BLOCKED}
										</p>
									))
									.when(
										(preview) => A.isEmpty(preview.findings),
										() => (
											<p
												role="status"
												className="flex items-start gap-2 rounded-md bg-pass-soft px-3 py-2 text-xs text-pass-ink"
											>
												<ShieldCheck size={14} className="mt-px shrink-0" aria-hidden />
												{GUARD_MESSAGE.CLEAN}
											</p>
										),
									)
									.otherwise(() => null)}
								<div className="min-h-40 rounded-md border border-line bg-panel px-3 py-2">
									<MaskedText text={state.data.blocked ? page.previewedText : state.data.output} />
								</div>
							</div>
						))
						.exhaustive()}
				</Panel>
			</div>
			<div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
				<Panel title={GUARD_MESSAGE.FINDINGS} flush>
					<GuardFindings findings={page.preview.data?.findings ?? []} text={page.previewedText} />
				</Panel>
				<GuardRules />
			</div>
		</>
	);
};
