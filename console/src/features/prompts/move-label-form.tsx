import { A } from "@mobily/ts-belt";
import type { FC, ReactElement } from "react";
import { BUTTON_VARIANT, Button } from "../../components/ui/button";
import { Field, Select } from "../../components/ui/field";
import { errorCopy } from "../../lib/api-client";
import { fill } from "../../lib/format";
import { PROMPTS_MESSAGE } from "../../messages/prompts/message";
import type { TPromptCard } from "./use-prompt-card";

export type TMoveLabelFormProps = {
	card: TPromptCard;
	name: string;
};

const FIELD_SUFFIX = {
	LABEL: "-label",
	VERSION: "-version",
} as const;

export const MoveLabelForm: FC<TMoveLabelFormProps> = (props): ReactElement => {
	const labelId = props.name + FIELD_SUFFIX.LABEL;
	const versionId = props.name + FIELD_SUFFIX.VERSION;
	return (
		<form
			className="flex flex-wrap items-end gap-3 px-4 py-3"
			onSubmit={(event) => {
				event.preventDefault();
				props.card.move();
			}}
		>
			<p className="w-full text-xs font-medium text-ink-2">{PROMPTS_MESSAGE.MOVE_LABEL}</p>
			<Field label={PROMPTS_MESSAGE.FIELD_LABEL} htmlFor={labelId}>
				<Select
					id={labelId}
					className="w-36 font-mono text-[12px]"
					value={props.card.label}
					onChange={(event) => props.card.setLabel(event.target.value)}
				>
					{A.map(props.card.labelOptions, (label) => (
						<option key={label} value={label}>
							{label}
						</option>
					))}
				</Select>
			</Field>
			<Field label={PROMPTS_MESSAGE.MOVE_TO} htmlFor={versionId}>
				<Select
					id={versionId}
					className="w-28 font-mono text-[12px]"
					value={String(props.card.version)}
					onChange={(event) => props.card.setVersion(Number(event.target.value))}
				>
					{A.map(props.card.versions, (version) => (
						<option key={version.version} value={String(version.version)}>
							{fill(PROMPTS_MESSAGE.VERSION, { version: version.version })}
						</option>
					))}
				</Select>
			</Field>
			<Button type="submit" variant={BUTTON_VARIANT.PRIMARY} disabled={props.card.mutation.isPending}>
				{props.card.mutation.isPending ? PROMPTS_MESSAGE.MOVING : PROMPTS_MESSAGE.MOVE}
			</Button>
			<p role="status" className="min-w-0 flex-1 text-[11px] text-ink-3">
				{props.card.mutation.isSuccess
					? fill(PROMPTS_MESSAGE.MOVED, { label: props.card.label, version: props.card.version })
					: fill(PROMPTS_MESSAGE.MOVE_HINT, { name: props.name, label: props.card.label })}
			</p>
			{props.card.mutation.error === null ? null : (
				<p role="alert" className="w-full rounded-md bg-fail-soft px-3 py-2 text-xs text-fail-ink">
					{errorCopy(props.card.mutation.error)}
				</p>
			)}
		</form>
	);
};
