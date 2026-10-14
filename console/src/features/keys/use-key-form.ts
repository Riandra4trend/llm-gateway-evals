import {
	keyCreateInputSchema,
	PII_MODE,
	type TApiKey,
	type TKeyCreateInput,
	type TPiiMode,
} from "@lge/contracts";
import { A, D } from "@mobily/ts-belt";
import { useState } from "react";
import { match } from "ts-pattern";
import { KEYS_MESSAGE } from "../../messages/keys/message";

export type TKeyFormValues = {
	name: string;
	team: string;
	allowedModels: ReadonlyArray<string>;
	rpmLimit: string;
	tpmLimit: string;
	monthlyBudgetIdr: string;
	piiMode: TPiiMode;
	cacheEnabled: boolean;
};

export type TKeyField = keyof TKeyFormValues;

export const KEY_FIELD = {
	NAME: "name",
	TEAM: "team",
	MODELS: "allowedModels",
	RPM: "rpmLimit",
	TPM: "tpmLimit",
	BUDGET: "monthlyBudgetIdr",
	MODE: "piiMode",
	CACHE: "cacheEnabled",
} as const satisfies Record<string, TKeyField>;
export type TKeyFormErrors = Partial<Record<TKeyField, string>>;

export type TKeyForm = {
	values: TKeyFormValues;
	errors: TKeyFormErrors;
	set: <K extends TKeyField>(field: K, value: TKeyFormValues[K]) => void;
	toggleModel: (alias: string) => void;
	validate: () => TKeyCreateInput | null;
};

const NEW_KEY_DEFAULT = {
	ALIAS: "chat-default",
	RPM: 60,
	TPM: 100_000,
	BUDGET_IDR: 1_000_000,
} as const;

export const NEW_KEY_VALUES: TKeyFormValues = {
	name: "",
	team: "",
	allowedModels: [NEW_KEY_DEFAULT.ALIAS],
	rpmLimit: String(NEW_KEY_DEFAULT.RPM),
	tpmLimit: String(NEW_KEY_DEFAULT.TPM),
	monthlyBudgetIdr: String(NEW_KEY_DEFAULT.BUDGET_IDR),
	piiMode: PII_MODE.TOKENISE,
	cacheEnabled: true,
};

export const valuesFromKey = (key: TApiKey): TKeyFormValues => ({
	name: key.name,
	team: key.team,
	allowedModels: key.allowedModels,
	rpmLimit: String(key.rpmLimit),
	tpmLimit: String(key.tpmLimit),
	monthlyBudgetIdr: String(key.monthlyBudgetIdr),
	piiMode: key.piiMode,
	cacheEnabled: key.cacheEnabled,
});

const fieldError = (field: string): string =>
	match(field)
		.with(KEY_FIELD.NAME, () => KEYS_MESSAGE.ERROR_NAME)
		.with(KEY_FIELD.TEAM, () => KEYS_MESSAGE.ERROR_TEAM)
		.with(KEY_FIELD.MODELS, () => KEYS_MESSAGE.ERROR_MODELS)
		.with(KEY_FIELD.BUDGET, () => KEYS_MESSAGE.ERROR_BUDGET)
		.otherwise(() => KEYS_MESSAGE.ERROR_NUMBER);

const toNumber = (value: string): number => (value.trim() === "" ? Number.NaN : Number(value));

export const useKeyForm = (initial: TKeyFormValues): TKeyForm => {
	const [values, setValues] = useState<TKeyFormValues>(initial);
	const [errors, setErrors] = useState<TKeyFormErrors>({});
	const set = <K extends TKeyField>(field: K, value: TKeyFormValues[K]): void => {
		setValues((previous) => ({ ...previous, [field]: value }));
		setErrors((previous) => D.deleteKey(previous, field));
	};
	const toggleModel = (alias: string): void =>
		set(
			KEY_FIELD.MODELS,
			A.includes(values.allowedModels, alias)
				? A.reject(values.allowedModels, (model) => model === alias)
				: A.append(values.allowedModels, alias),
		);
	const validate = (): TKeyCreateInput | null => {
		const parsed = keyCreateInputSchema.safeParse({
			name: values.name.trim(),
			team: values.team.trim(),
			allowedModels: values.allowedModels,
			rpmLimit: toNumber(values.rpmLimit),
			tpmLimit: toNumber(values.tpmLimit),
			monthlyBudgetIdr: toNumber(values.monthlyBudgetIdr),
			piiMode: values.piiMode,
			cacheEnabled: values.cacheEnabled,
		});
		if (parsed.success) {
			setErrors({});
			return parsed.data;
		}
		setErrors(
			A.reduce(parsed.error.issues, {} as TKeyFormErrors, (found, issue) => {
				const field = String(issue.path[0] ?? "");
				return { ...found, [field]: fieldError(field) };
			}),
		);
		return null;
	};
	return { values, errors, set, toggleModel, validate };
};
