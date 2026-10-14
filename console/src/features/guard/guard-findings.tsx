import type { TPiiFinding } from "@lge/contracts";
import { A } from "@mobily/ts-belt";
import type { FC, ReactElement } from "react";
import { Badge } from "../../components/ui/badge";
import { TONE } from "../../components/ui/cn";
import { Row, Table, Td, Th } from "../../components/ui/table";
import { GUARD_MESSAGE } from "../../messages/guard/message";
import { PII_CONFIDENCE_LABEL, PII_KIND_LABEL, PII_REASON_LABEL } from "../../messages/labels/message";

export type TGuardFindingsProps = {
	findings: ReadonlyArray<TPiiFinding>;
	text: string;
};

export const GuardFindings: FC<TGuardFindingsProps> = (props): ReactElement => (
	<Table label={GUARD_MESSAGE.FINDINGS}>
		<thead>
			<tr>
				<Th>{GUARD_MESSAGE.COLUMN_KIND}</Th>
				<Th>{GUARD_MESSAGE.COLUMN_TEXT}</Th>
				<Th className="hidden sm:table-cell">{GUARD_MESSAGE.COLUMN_REPLACEMENT}</Th>
				<Th className="hidden md:table-cell">{GUARD_MESSAGE.COLUMN_CONFIDENCE}</Th>
				<Th className="hidden lg:table-cell">{GUARD_MESSAGE.COLUMN_REASON}</Th>
			</tr>
		</thead>
		<tbody>
			{A.map(props.findings, (finding) => (
				<Row key={`${finding.start}-${finding.end}`}>
					<Td className="whitespace-nowrap font-medium text-ink">{PII_KIND_LABEL[finding.kind]}</Td>
					<Td className="font-mono text-[12px] text-ink-2">{props.text.slice(finding.start, finding.end)}</Td>
					<Td className="hidden sm:table-cell">
						<span className="rounded-sm bg-mask px-1 py-px font-mono text-[11px] text-on-mask">
							{finding.replacement}
						</span>
					</Td>
					<Td className="hidden md:table-cell">
						<Badge tone={TONE.NEUTRAL} withIcon={false}>
							{PII_CONFIDENCE_LABEL[finding.confidence]}
						</Badge>
					</Td>
					<Td className="hidden text-xs text-ink-2 lg:table-cell">{PII_REASON_LABEL[finding.reason]}</Td>
				</Row>
			))}
		</tbody>
	</Table>
);
