import { A } from "@mobily/ts-belt";
import { CircleCheck, CircleMinus } from "lucide-react";
import type { FC, ReactElement } from "react";
import { Panel } from "../../components/ui/panel";
import { GUARD_MESSAGE } from "../../messages/guard/message";

const DETECTED = [
	GUARD_MESSAGE.RULE_NIK,
	GUARD_MESSAGE.RULE_NPWP,
	GUARD_MESSAGE.RULE_PHONE,
	GUARD_MESSAGE.RULE_EMAIL,
	GUARD_MESSAGE.RULE_CARD,
	GUARD_MESSAGE.RULE_BANK,
] as const;

export const GuardRules: FC = (): ReactElement => (
	<Panel title={GUARD_MESSAGE.RULES_TITLE}>
		<ul className="space-y-2 text-xs text-ink-2">
			{A.map(DETECTED, (rule) => (
				<li key={rule} className="flex gap-2">
					<CircleCheck size={14} className="mt-px shrink-0 text-pass" aria-hidden />
					{rule}
				</li>
			))}
			<li className="flex gap-2 text-ink-3">
				<CircleMinus size={14} className="mt-px shrink-0" aria-hidden />
				{GUARD_MESSAGE.RULE_LIMIT}
			</li>
		</ul>
	</Panel>
);
