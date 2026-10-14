import type { TCaseResult, TGrade, TGraderComparison, TSampleResult } from "@lge/contracts";
import { A, G } from "@mobily/ts-belt";
import { Check, ChevronDown, ChevronRight, X } from "lucide-react";
import { type FC, Fragment, type ReactElement } from "react";
import { match } from "ts-pattern";
import { BUTTON_SIZE, BUTTON_VARIANT, Button } from "../../components/ui/button";
import { cn } from "../../components/ui/cn";
import { MaskedText } from "../../components/ui/masked-text";
import { Row, Table, Td, Th } from "../../components/ui/table";
import { graderLabel, sortedCases } from "../../lib/eval-view";
import { fill, formatSigned } from "../../lib/format";
import { EVALS_MESSAGE } from "../../messages/evals/message";
import { GRADER_LABEL } from "../../messages/labels/message";

export type TEvalCasesTableProps = {
	cases: ReadonlyArray<TCaseResult>;
	graders: ReadonlyArray<TGraderComparison>;
	expanded: ReadonlyArray<string>;
	onToggle: (caseId: string) => void;
};

const SCORE_DIGITS = 3;
const COLUMNS = 6;

const changeClass = (diff: number): string =>
	match(Math.sign(diff))
		.with(1, () => "text-pass-ink")
		.with(-1, () => "text-fail-ink")
		.otherwise(() => "text-ink-3");

type TGradeChipProps = {
	grade: TGrade;
	label: string;
};

const GradeChip: FC<TGradeChipProps> = (props): ReactElement => (
	<span
		title={props.grade.detail}
		className={cn(
			"inline-flex h-5 items-center gap-1 whitespace-nowrap rounded-sm px-1.5 text-[11px]",
			props.grade.passed ? "bg-pass-soft text-pass-ink" : "bg-fail-soft text-fail-ink",
		)}
	>
		{props.grade.passed ? <Check size={12} aria-hidden /> : <X size={12} aria-hidden />}
		<span className="sr-only">
			{props.grade.passed ? EVALS_MESSAGE.GRADE_PASSED : EVALS_MESSAGE.GRADE_FAILED}
		</span>
		{props.label}
	</span>
);

type TOutputProps = {
	title: string;
	sample: TSampleResult;
};

const Output: FC<TOutputProps> = (props): ReactElement => (
	<div className="min-w-0">
		<p className="mb-1 text-[11px] font-medium text-ink-3">{props.title}</p>
		{props.sample.errorCode === null ? null : (
			<p className="mb-1 font-mono text-[11px] text-fail-ink">
				{fill(EVALS_MESSAGE.CASE_ERROR, { code: props.sample.errorCode })}
			</p>
		)}
		<div className="max-h-56 overflow-y-auto rounded-md border border-line bg-panel px-3 py-2">
			<MaskedText text={props.sample.output} />
		</div>
	</div>
);

export const EvalCasesTable: FC<TEvalCasesTableProps> = (props): ReactElement => (
	<Table label={EVALS_MESSAGE.CASES_TITLE}>
		<thead>
			<tr>
				<Th>{EVALS_MESSAGE.COLUMN_CASE}</Th>
				<Th className="text-right">{EVALS_MESSAGE.COLUMN_BASELINE}</Th>
				<Th className="text-right">{EVALS_MESSAGE.COLUMN_CANDIDATE}</Th>
				<Th className="text-right">{EVALS_MESSAGE.COLUMN_CHANGE_SHORT}</Th>
				<Th className="hidden md:table-cell">{EVALS_MESSAGE.COLUMN_GRADES}</Th>
				<Th className="text-right">
					<span className="sr-only">{EVALS_MESSAGE.SHOW_OUTPUTS}</span>
				</Th>
			</tr>
		</thead>
		<tbody>
			{A.map(sortedCases(props.cases), (result) => {
				const open = A.includes(props.expanded, result.caseId);
				return (
					<Fragment key={result.caseId}>
						<Row>
							<Td className="whitespace-nowrap font-mono text-[12px] text-ink">{result.caseId}</Td>
							<Td className="tabular text-right text-ink-2">{result.baseline.score.toFixed(SCORE_DIGITS)}</Td>
							<Td className="tabular text-right">{result.candidate.score.toFixed(SCORE_DIGITS)}</Td>
							<Td className={cn("tabular text-right font-medium", changeClass(result.diff))}>
								{formatSigned(result.diff)}
							</Td>
							<Td className="hidden md:table-cell">
								<span className="flex flex-wrap gap-1">
									{A.mapWithIndex(result.candidate.grades, (index, grade) => {
										const grader = A.get(props.graders, index);
										return (
											<GradeChip
												key={`${grade.kind}-${index}`}
												grade={grade}
												label={G.isNotNullable(grader) ? graderLabel(grader) : GRADER_LABEL[grade.kind]}
											/>
										);
									})}
								</span>
							</Td>
							<Td className="text-right">
								<Button
									size={BUTTON_SIZE.SM}
									variant={BUTTON_VARIANT.GHOST}
									aria-expanded={open}
									icon={open ? <ChevronDown size={13} aria-hidden /> : <ChevronRight size={13} aria-hidden />}
									onClick={() => props.onToggle(result.caseId)}
								>
									<span className="sr-only sm:not-sr-only">
										{open ? EVALS_MESSAGE.HIDE_OUTPUTS : EVALS_MESSAGE.SHOW_OUTPUTS}
									</span>
								</Button>
							</Td>
						</Row>
						{open ? (
							<tr>
								<td colSpan={COLUMNS} className="border-b border-line bg-panel-muted px-3 py-3">
									<div className="grid gap-3 md:grid-cols-2">
										<Output title={EVALS_MESSAGE.OUTPUT_BASELINE} sample={result.baseline} />
										<Output title={EVALS_MESSAGE.OUTPUT_CANDIDATE} sample={result.candidate} />
									</div>
								</td>
							</tr>
						) : null}
					</Fragment>
				);
			})}
		</tbody>
	</Table>
);
