import { KEY_STATUS, MICRO_PER_RUPIAH, type TApiKey } from "@lge/contracts";
import { A } from "@mobily/ts-belt";
import type { FC, ReactElement } from "react";
import { Badge } from "../../components/ui/badge";
import { BUTTON_SIZE, BUTTON_VARIANT, Button } from "../../components/ui/button";
import { cn, TONE } from "../../components/ui/cn";
import { Meter } from "../../components/ui/meter";
import { Mono } from "../../components/ui/mono";
import { Row, Table, Td, Th } from "../../components/ui/table";
import {
	fill,
	formatCompact,
	formatDayTime,
	formatInteger,
	formatRupiah,
	formatRupiahMicro,
} from "../../lib/format";
import { KEYS_MESSAGE } from "../../messages/keys/message";
import { KEY_STATUS_LABEL, PII_MODE_LABEL } from "../../messages/labels/message";

export type TKeysTableProps = {
	keys: ReadonlyArray<TApiKey>;
	onEdit: (key: TApiKey) => void;
	onRevoke: (key: TApiKey) => void;
};

type TKeyCellProps = {
	apiKey: TApiKey;
};

const MAX_ALIASES = 2;

const AliasesCell: FC<TKeyCellProps> = (props): ReactElement => (
	<span className="flex flex-wrap gap-1">
		{A.map(A.take(props.apiKey.allowedModels, MAX_ALIASES), (alias) => (
			<span
				key={alias}
				className="rounded-sm bg-panel-muted px-1.5 font-mono text-[11px] leading-5 text-ink-2"
			>
				{alias}
			</span>
		))}
		{A.length(props.apiKey.allowedModels) > MAX_ALIASES ? (
			<span className="px-1 text-[11px] leading-5 text-ink-3">
				{fill(KEYS_MESSAGE.MORE_ALIASES, { count: A.length(props.apiKey.allowedModels) - MAX_ALIASES })}
			</span>
		) : null}
	</span>
);

const BudgetCell: FC<TKeyCellProps> = (props): ReactElement => {
	const budgetMicro = props.apiKey.monthlyBudgetIdr * MICRO_PER_RUPIAH;
	const ratio = budgetMicro === 0 ? 0 : props.apiKey.monthSpendMicroIdr / budgetMicro;
	return budgetMicro === 0 ? (
		<p className="text-[11px] text-ink-3">{KEYS_MESSAGE.BUDGET_ZERO}</p>
	) : (
		<div className="w-44">
			<Meter ratio={ratio} label={KEYS_MESSAGE.COLUMN_BUDGET} />
			<p className="tabular mt-1 text-[11px] text-ink-2">
				{fill(KEYS_MESSAGE.BUDGET_OF, {
					spent: formatRupiahMicro(props.apiKey.monthSpendMicroIdr),
					budget: formatRupiah(props.apiKey.monthlyBudgetIdr),
				})}
			</p>
			{props.apiKey.reservedMicroIdr > 0 ? (
				<p className="tabular text-[10px] text-ink-3">
					{fill(KEYS_MESSAGE.RESERVED, { amount: formatRupiahMicro(props.apiKey.reservedMicroIdr) })}
				</p>
			) : null}
		</div>
	);
};

export const KeysTable: FC<TKeysTableProps> = (props): ReactElement => (
	<Table label={KEYS_MESSAGE.TITLE}>
		<thead>
			<tr>
				<Th>{KEYS_MESSAGE.COLUMN_KEY}</Th>
				<Th className="hidden md:table-cell">{KEYS_MESSAGE.COLUMN_MODELS}</Th>
				<Th className="hidden sm:table-cell">{KEYS_MESSAGE.COLUMN_GUARD}</Th>
				<Th className="hidden lg:table-cell">{KEYS_MESSAGE.COLUMN_LIMITS}</Th>
				<Th>{KEYS_MESSAGE.COLUMN_BUDGET}</Th>
				<Th className="hidden text-right xl:table-cell">{KEYS_MESSAGE.COLUMN_TRAFFIC}</Th>
				<Th className="hidden xl:table-cell">{KEYS_MESSAGE.COLUMN_LAST_USED}</Th>
				<Th className="text-right">{KEYS_MESSAGE.COLUMN_ACTIONS}</Th>
			</tr>
		</thead>
		<tbody>
			{A.map(props.keys, (key) => {
				const revoked = key.status === KEY_STATUS.REVOKED;
				return (
					<Row key={key.id} className={revoked ? "opacity-60" : ""}>
						<Td className="max-w-[15rem]">
							<div className="flex items-center gap-2">
								<Mono value={key.name} className={cn("text-ink", revoked ? "line-through" : "")} truncate />
								{revoked ? <Badge tone={TONE.NEUTRAL}>{KEY_STATUS_LABEL[key.status]}</Badge> : null}
							</div>
							<p className="truncate text-[11px] text-ink-3">
								{key.team}{" "}
								<span className="font-mono">{fill(KEYS_MESSAGE.SECRET_PREFIX, { prefix: key.prefix })}</span>
							</p>
						</Td>
						<Td className="hidden md:table-cell">
							<AliasesCell apiKey={key} />
						</Td>
						<Td className="hidden sm:table-cell">
							<Badge tone={TONE.NEUTRAL} withIcon={false}>
								{PII_MODE_LABEL[key.piiMode]}
							</Badge>
						</Td>
						<Td className="tabular hidden whitespace-nowrap text-[12px] text-ink-2 lg:table-cell">
							<p>{fill(KEYS_MESSAGE.RPM, { value: formatInteger(key.rpmLimit) })}</p>
							<p>{fill(KEYS_MESSAGE.TPM, { value: formatCompact(key.tpmLimit) })}</p>
						</Td>
						<Td>
							<BudgetCell apiKey={key} />
						</Td>
						<Td className="tabular hidden text-right xl:table-cell">{formatInteger(key.requests24h)}</Td>
						<Td className="tabular hidden whitespace-nowrap text-ink-2 xl:table-cell">
							{key.lastUsedAt === null ? KEYS_MESSAGE.NEVER : formatDayTime(key.lastUsedAt)}
						</Td>
						<Td className="whitespace-nowrap text-right">
							<div className="inline-flex gap-1">
								<Button
									size={BUTTON_SIZE.SM}
									variant={BUTTON_VARIANT.GHOST}
									disabled={revoked}
									onClick={() => props.onEdit(key)}
								>
									{KEYS_MESSAGE.EDIT}
								</Button>
								<Button
									size={BUTTON_SIZE.SM}
									variant={BUTTON_VARIANT.DANGER}
									disabled={revoked}
									onClick={() => props.onRevoke(key)}
								>
									{KEYS_MESSAGE.REVOKE}
								</Button>
							</div>
						</Td>
					</Row>
				);
			})}
		</tbody>
	</Table>
);
