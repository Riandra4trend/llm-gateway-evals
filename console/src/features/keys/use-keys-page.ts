import type { TApiKey, TApiKeyList, TKeyCreated, TKeyCreateInput } from "@lge/contracts";
import { A, D } from "@mobily/ts-belt";
import type { UseQueryResult } from "@tanstack/react-query";
import { useState } from "react";
import { useCreateKey, useKeys, useRevokeKey, useRouting, useUpdateKey } from "../../hooks/use-config";
import { KEY_FIELD } from "./use-key-form";

export const KEYS_DIALOG = {
	NONE: "none",
	CREATE: "create",
	EDIT: "edit",
	REVOKE: "revoke",
	SECRET: "secret",
} as const;

export type TKeysDialog =
	| { kind: typeof KEYS_DIALOG.NONE }
	| { kind: typeof KEYS_DIALOG.CREATE }
	| { kind: typeof KEYS_DIALOG.EDIT; key: TApiKey }
	| { kind: typeof KEYS_DIALOG.REVOKE; key: TApiKey }
	| { kind: typeof KEYS_DIALOG.SECRET; created: TKeyCreated };

export type TKeysPage = {
	keys: UseQueryResult<TApiKeyList>;
	aliases: ReadonlyArray<string>;
	dialog: TKeysDialog;
	openCreate: () => void;
	openEdit: (key: TApiKey) => void;
	openRevoke: (key: TApiKey) => void;
	close: () => void;
	create: (input: TKeyCreateInput) => void;
	update: (id: string, input: TKeyCreateInput) => void;
	revoke: (id: string) => void;
	pending: boolean;
	error: Error | null;
};

const CLOSED: TKeysDialog = { kind: KEYS_DIALOG.NONE };

export const useKeysPage = (): TKeysPage => {
	const keys = useKeys();
	const routing = useRouting();
	const createKey = useCreateKey();
	const updateKey = useUpdateKey();
	const revokeKey = useRevokeKey();
	const [dialog, setDialog] = useState<TKeysDialog>(CLOSED);
	const reset = (): void => {
		createKey.reset();
		updateKey.reset();
		revokeKey.reset();
	};
	const show = (next: TKeysDialog): void => {
		reset();
		setDialog(next);
	};
	return {
		keys,
		aliases: A.map(routing.data?.aliases ?? [], (alias) => alias.alias),
		dialog,
		openCreate: (): void => show({ kind: KEYS_DIALOG.CREATE }),
		openEdit: (key: TApiKey): void => show({ kind: KEYS_DIALOG.EDIT, key }),
		openRevoke: (key: TApiKey): void => show({ kind: KEYS_DIALOG.REVOKE, key }),
		close: (): void => show(CLOSED),
		create: (input: TKeyCreateInput): void =>
			createKey.mutate(input, { onSuccess: (created) => setDialog({ kind: KEYS_DIALOG.SECRET, created }) }),
		update: (id: string, input: TKeyCreateInput): void =>
			updateKey.mutate(
				{ id, input: D.deleteKey(input, KEY_FIELD.NAME) },
				{ onSuccess: () => setDialog(CLOSED) },
			),
		revoke: (id: string): void => revokeKey.mutate(id, { onSuccess: () => setDialog(CLOSED) }),
		pending: createKey.isPending || updateKey.isPending || revokeKey.isPending,
		error: createKey.error ?? updateKey.error ?? revokeKey.error,
	};
};
