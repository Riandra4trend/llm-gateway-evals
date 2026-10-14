import { KEY_ISSUE, type TKeyCreateInput } from "@lge/contracts";
import { A } from "@mobily/ts-belt";
import type { FC, FormEvent, ReactElement } from "react";
import { match } from "ts-pattern";
import { BUTTON_VARIANT, Button } from "../../components/ui/button";
import { Dialog } from "../../components/ui/dialog";
import { Checkbox, Field, TextInput } from "../../components/ui/field";
import { Segmented } from "../../components/ui/segmented";
import { errorCopy, issueCodes } from "../../lib/api-client";
import { fill } from "../../lib/format";
import { isPiiMode, PII_MODE_OPTIONS } from "../../lib/pii-modes";
import { COMMON_MESSAGE } from "../../messages/common/message";
import { KEYS_MESSAGE } from "../../messages/keys/message";
import { PII_MODE_HINT } from "../../messages/labels/message";
import { KEY_FIELD, type TKeyFormValues, useKeyForm } from "./use-key-form";

export type TKeyFormDialogProps = {
	editing: boolean;
	initial: TKeyFormValues;
	aliases: ReadonlyArray<string>;
	pending: boolean;
	error: Error | null;
	onClose: () => void;
	onSubmit: (input: TKeyCreateInput) => void;
};

const FORM_ID = "key-form";
const FIELD_ID = {
	NAME: "key-name",
	TEAM: "key-team",
	RPM: "key-rpm",
	TPM: "key-tpm",
	BUDGET: "key-budget",
} as const;

const serverError = (error: Error): string =>
	match(issueCodes(error))
		.when(
			(codes) => A.includes(codes, KEY_ISSUE.NAME_TAKEN),
			() => KEYS_MESSAGE.ERROR_NAME_TAKEN,
		)
		.when(
			(codes) => A.includes(codes, KEY_ISSUE.UNKNOWN_ALIAS),
			() => KEYS_MESSAGE.ERROR_UNKNOWN_ALIAS,
		)
		.otherwise(() => errorCopy(error));

export const KeyFormDialog: FC<TKeyFormDialogProps> = (props): ReactElement => {
	const form = useKeyForm(props.initial);
	const submitLabel = match({ pending: props.pending, editing: props.editing })
		.with({ pending: true }, () => KEYS_MESSAGE.SAVING)
		.with({ editing: true }, () => KEYS_MESSAGE.SAVE_EDIT)
		.otherwise(() => KEYS_MESSAGE.SAVE_CREATE);
	const submit = (event: FormEvent<HTMLFormElement>): void => {
		event.preventDefault();
		const input = form.validate();
		if (input !== null) {
			props.onSubmit(input);
		}
	};
	return (
		<Dialog
			open
			wide
			title={
				props.editing
					? fill(KEYS_MESSAGE.FORM_EDIT_TITLE, { name: props.initial.name })
					: KEYS_MESSAGE.FORM_CREATE_TITLE
			}
			onClose={props.onClose}
			footer={
				<>
					<Button onClick={props.onClose}>{COMMON_MESSAGE.CANCEL}</Button>
					<Button type="submit" form={FORM_ID} variant={BUTTON_VARIANT.PRIMARY} disabled={props.pending}>
						{submitLabel}
					</Button>
				</>
			}
		>
			<form id={FORM_ID} noValidate onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
				<Field
					label={KEYS_MESSAGE.FIELD_NAME}
					hint={form.errors.name ?? KEYS_MESSAGE.FIELD_NAME_HINT}
					htmlFor={FIELD_ID.NAME}
				>
					<TextInput
						id={FIELD_ID.NAME}
						value={form.values.name}
						disabled={props.editing}
						aria-invalid={form.errors.name !== undefined}
						className="font-mono"
						onChange={(event) => form.set(KEY_FIELD.NAME, event.target.value)}
					/>
				</Field>
				<Field label={KEYS_MESSAGE.FIELD_TEAM} hint={form.errors.team} htmlFor={FIELD_ID.TEAM}>
					<TextInput
						id={FIELD_ID.TEAM}
						value={form.values.team}
						aria-invalid={form.errors.team !== undefined}
						onChange={(event) => form.set(KEY_FIELD.TEAM, event.target.value)}
					/>
				</Field>
				<fieldset className="sm:col-span-2">
					<legend className="text-xs font-medium text-ink-2">{KEYS_MESSAGE.FIELD_MODELS}</legend>
					<div className="mt-1.5 grid gap-1.5 sm:grid-cols-3">
						{A.map(props.aliases, (alias) => (
							<Checkbox
								key={alias}
								label={alias}
								className="font-mono text-[12px]"
								checked={A.includes(form.values.allowedModels, alias)}
								onChange={() => form.toggleModel(alias)}
							/>
						))}
					</div>
					{form.errors.allowedModels === undefined ? null : (
						<p className="mt-1 text-[11px] text-fail-ink">{form.errors.allowedModels}</p>
					)}
				</fieldset>
				<div className="grid gap-4 sm:col-span-2 sm:grid-cols-3">
					<Field label={KEYS_MESSAGE.FIELD_RPM} hint={form.errors.rpmLimit} htmlFor={FIELD_ID.RPM}>
						<TextInput
							id={FIELD_ID.RPM}
							inputMode="numeric"
							className="tabular"
							value={form.values.rpmLimit}
							onChange={(event) => form.set(KEY_FIELD.RPM, event.target.value)}
						/>
					</Field>
					<Field label={KEYS_MESSAGE.FIELD_TPM} hint={form.errors.tpmLimit} htmlFor={FIELD_ID.TPM}>
						<TextInput
							id={FIELD_ID.TPM}
							inputMode="numeric"
							className="tabular"
							value={form.values.tpmLimit}
							onChange={(event) => form.set(KEY_FIELD.TPM, event.target.value)}
						/>
					</Field>
					<Field
						label={KEYS_MESSAGE.FIELD_BUDGET}
						hint={form.errors.monthlyBudgetIdr}
						htmlFor={FIELD_ID.BUDGET}
					>
						<TextInput
							id={FIELD_ID.BUDGET}
							inputMode="numeric"
							className="tabular"
							value={form.values.monthlyBudgetIdr}
							onChange={(event) => form.set(KEY_FIELD.BUDGET, event.target.value)}
						/>
					</Field>
				</div>
				<div className="flex flex-col gap-1.5 sm:col-span-2">
					<span className="text-xs font-medium text-ink-2">{KEYS_MESSAGE.FIELD_MODE}</span>
					<Segmented
						label={KEYS_MESSAGE.FIELD_MODE}
						value={form.values.piiMode}
						options={PII_MODE_OPTIONS}
						onChange={(value) => (isPiiMode(value) ? form.set(KEY_FIELD.MODE, value) : undefined)}
					/>
					<p className="text-[11px] text-ink-3">{PII_MODE_HINT[form.values.piiMode]}</p>
				</div>
				<Checkbox
					className="sm:col-span-2"
					label={KEYS_MESSAGE.FIELD_CACHE}
					checked={form.values.cacheEnabled}
					onChange={(event) => form.set(KEY_FIELD.CACHE, event.target.checked)}
				/>
				{props.error === null ? null : (
					<p role="alert" className="rounded-md bg-fail-soft px-3 py-2 text-xs text-fail-ink sm:col-span-2">
						{serverError(props.error)}
					</p>
				)}
			</form>
		</Dialog>
	);
};
