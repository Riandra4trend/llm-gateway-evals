import { A } from "@mobily/ts-belt";
import type { FC, ReactElement } from "react";
import { SHORTCUT_MESSAGE } from "../../messages/common/message";
import { KEYBOARD, SHORTCUT } from "../../shared/routes";
import { Dialog } from "../ui/dialog";

export type TShortcutsDialogProps = {
	open: boolean;
	onClose: () => void;
};

const ROWS: ReadonlyArray<readonly [ReadonlyArray<string>, string]> = [
	[[SHORTCUT.PREFIX, SHORTCUT.OVERVIEW], SHORTCUT_MESSAGE.GO_OVERVIEW],
	[[SHORTCUT.PREFIX, SHORTCUT.REQUESTS], SHORTCUT_MESSAGE.GO_REQUESTS],
	[[SHORTCUT.PREFIX, SHORTCUT.KEYS], SHORTCUT_MESSAGE.GO_KEYS],
	[[SHORTCUT.PREFIX, SHORTCUT.ROUTING], SHORTCUT_MESSAGE.GO_ROUTING],
	[[SHORTCUT.PREFIX, SHORTCUT.EVALS], SHORTCUT_MESSAGE.GO_EVALS],
	[[SHORTCUT.PREFIX, SHORTCUT.PROMPTS], SHORTCUT_MESSAGE.GO_PROMPTS],
	[[SHORTCUT.PREFIX, SHORTCUT.GUARD], SHORTCUT_MESSAGE.GO_GUARD],
	[[SHORTCUT.SEARCH], SHORTCUT_MESSAGE.SEARCH],
	[[SHORTCUT.DOWN, SHORTCUT.UP], SHORTCUT_MESSAGE.ROWS],
	[[KEYBOARD.ENTER], SHORTCUT_MESSAGE.OPEN],
	[[KEYBOARD.ESCAPE], SHORTCUT_MESSAGE.CLOSE],
	[[SHORTCUT.THEME], SHORTCUT_MESSAGE.THEME],
	[[SHORTCUT.HELP], SHORTCUT_MESSAGE.HELP],
];

export const ShortcutsDialog: FC<TShortcutsDialogProps> = (props): ReactElement | null => (
	<Dialog open={props.open} title={SHORTCUT_MESSAGE.TITLE} onClose={props.onClose}>
		<dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-[13px]">
			{A.map(ROWS, ([keys, label]) => (
				<div key={label} className="contents">
					<dt className="flex gap-1">
						{A.map(keys, (key) => (
							<kbd
								key={key}
								className="rounded-sm border border-line-strong bg-panel-muted px-1.5 font-mono text-[11px] text-ink"
							>
								{key}
							</kbd>
						))}
					</dt>
					<dd className="text-ink-2">{label}</dd>
				</div>
			))}
		</dl>
	</Dialog>
);
