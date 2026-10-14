import type { TApiKey, TKeyCreated } from "@lge/contracts";
import { KeyRound } from "lucide-react";
import type { FC, ReactElement } from "react";
import { BUTTON_VARIANT, Button } from "../../components/ui/button";
import { Dialog } from "../../components/ui/dialog";
import { CopyButton } from "../../components/ui/mono";
import { errorCopy } from "../../lib/api-client";
import { fill } from "../../lib/format";
import { COMMON_MESSAGE } from "../../messages/common/message";
import { KEYS_MESSAGE } from "../../messages/keys/message";

export type TSecretDialogProps = {
	created: TKeyCreated;
	onClose: () => void;
};

export const SecretDialog: FC<TSecretDialogProps> = (props): ReactElement => (
	<Dialog
		open
		title={KEYS_MESSAGE.SECRET_TITLE}
		onClose={props.onClose}
		footer={
			<Button variant={BUTTON_VARIANT.PRIMARY} onClick={props.onClose}>
				{KEYS_MESSAGE.SECRET_DONE}
			</Button>
		}
	>
		<p className="text-[13px] text-ink-2">{KEYS_MESSAGE.SECRET_BODY}</p>
		<div className="mt-3 rounded-md border border-line bg-panel px-3 py-2">
			<p className="flex items-center gap-1.5 text-[11px] text-ink-3">
				<KeyRound size={12} aria-hidden />
				{KEYS_MESSAGE.SECRET_LABEL}
				<span className="font-mono text-ink-2">{props.created.key.name}</span>
			</p>
			<div className="mt-1.5 flex items-center gap-2">
				<code className="min-w-0 flex-1 break-all font-mono text-[12px] text-ink">
					{props.created.secret}
				</code>
				<CopyButton value={props.created.secret} />
			</div>
		</div>
	</Dialog>
);

export type TRevokeDialogProps = {
	apiKey: TApiKey;
	pending: boolean;
	error: Error | null;
	onClose: () => void;
	onConfirm: () => void;
};

export const RevokeDialog: FC<TRevokeDialogProps> = (props): ReactElement => (
	<Dialog
		open
		title={fill(KEYS_MESSAGE.REVOKE_TITLE, { name: props.apiKey.name })}
		onClose={props.onClose}
		footer={
			<>
				<Button onClick={props.onClose}>{COMMON_MESSAGE.CANCEL}</Button>
				<Button variant={BUTTON_VARIANT.DANGER} disabled={props.pending} onClick={props.onConfirm}>
					{props.pending ? KEYS_MESSAGE.REVOKING : KEYS_MESSAGE.REVOKE_CONFIRM}
				</Button>
			</>
		}
	>
		<p className="text-[13px] text-ink-2">{KEYS_MESSAGE.REVOKE_BODY}</p>
		{props.error === null ? null : (
			<p role="alert" className="mt-3 rounded-md bg-fail-soft px-3 py-2 text-xs text-fail-ink">
				{errorCopy(props.error)}
			</p>
		)}
	</Dialog>
);
