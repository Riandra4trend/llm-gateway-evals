import { A } from "@mobily/ts-belt";
import { Plus } from "lucide-react";
import type { FC, ReactElement } from "react";
import { match } from "ts-pattern";
import { BUTTON_VARIANT, Button } from "../../components/ui/button";
import { PageHeader, Panel } from "../../components/ui/panel";
import { EmptyState, ErrorState, Skeleton } from "../../components/ui/states";
import { VIEW, viewState } from "../../lib/view-state";
import { KEYS_MESSAGE } from "../../messages/keys/message";
import { RevokeDialog, SecretDialog } from "./key-dialogs";
import { KeyFormDialog } from "./key-form-dialog";
import { KeysSummary } from "./keys-summary";
import { KeysTable } from "./keys-table";
import { NEW_KEY_VALUES, valuesFromKey } from "./use-key-form";
import { KEYS_DIALOG, useKeysPage } from "./use-keys-page";

export const KeysPage: FC = (): ReactElement => {
	const page = useKeysPage();
	const view = viewState(page.keys, (data) => A.isEmpty(data.items));
	return (
		<>
			<PageHeader
				title={KEYS_MESSAGE.TITLE}
				subtitle={KEYS_MESSAGE.SUBTITLE}
				actions={
					<Button
						variant={BUTTON_VARIANT.PRIMARY}
						icon={<Plus size={14} aria-hidden />}
						onClick={page.openCreate}
					>
						{KEYS_MESSAGE.CREATE}
					</Button>
				}
			/>
			{match(view)
				.with({ kind: VIEW.ERROR }, (state) => (
					<Panel>
						<ErrorState error={state.error} onRetry={() => void page.keys.refetch()} />
					</Panel>
				))
				.with({ kind: VIEW.LOADING }, () => (
					<Panel>
						<Skeleton rows={8} height={22} />
					</Panel>
				))
				.with({ kind: VIEW.EMPTY }, () => (
					<Panel>
						<EmptyState title={KEYS_MESSAGE.EMPTY_TITLE} body={KEYS_MESSAGE.EMPTY_BODY} />
					</Panel>
				))
				.with({ kind: VIEW.READY }, (state) => (
					<>
						<KeysSummary keys={state.data.items} />
						<Panel flush>
							<KeysTable keys={state.data.items} onEdit={page.openEdit} onRevoke={page.openRevoke} />
						</Panel>
					</>
				))
				.exhaustive()}
			{match(page.dialog)
				.with({ kind: KEYS_DIALOG.NONE }, () => null)
				.with({ kind: KEYS_DIALOG.CREATE }, () => (
					<KeyFormDialog
						editing={false}
						initial={NEW_KEY_VALUES}
						aliases={page.aliases}
						pending={page.pending}
						error={page.error}
						onClose={page.close}
						onSubmit={page.create}
					/>
				))
				.with({ kind: KEYS_DIALOG.EDIT }, (dialog) => (
					<KeyFormDialog
						editing
						initial={valuesFromKey(dialog.key)}
						aliases={page.aliases}
						pending={page.pending}
						error={page.error}
						onClose={page.close}
						onSubmit={(input) => page.update(dialog.key.id, input)}
					/>
				))
				.with({ kind: KEYS_DIALOG.REVOKE }, (dialog) => (
					<RevokeDialog
						apiKey={dialog.key}
						pending={page.pending}
						error={page.error}
						onClose={page.close}
						onConfirm={() => page.revoke(dialog.key.id)}
					/>
				))
				.with({ kind: KEYS_DIALOG.SECRET }, (dialog) => (
					<SecretDialog created={dialog.created} onClose={page.close} />
				))
				.exhaustive()}
		</>
	);
};
