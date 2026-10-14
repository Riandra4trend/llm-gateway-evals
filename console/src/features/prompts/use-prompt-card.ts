import { PROMPT_LABEL, type TPrompt, type TPromptVersion } from "@lge/contracts";
import { A, D } from "@mobily/ts-belt";
import type { UseMutationResult } from "@tanstack/react-query";
import { useState } from "react";
import { type TLabelMove, useMoveLabel } from "../../hooks/use-config";

export type TPromptCard = {
	versions: ReadonlyArray<TPromptVersion>;
	labelOptions: ReadonlyArray<string>;
	labelsFor: (version: number) => ReadonlyArray<string>;
	open: number | null;
	toggle: (version: number) => void;
	label: string;
	setLabel: (label: string) => void;
	version: number;
	setVersion: (version: number) => void;
	move: () => void;
	mutation: UseMutationResult<TPrompt, Error, TLabelMove>;
};

const newestFirst = (versions: ReadonlyArray<TPromptVersion>): ReadonlyArray<TPromptVersion> =>
	A.sort(versions, (left, right) => right.version - left.version);

export const usePromptCard = (prompt: TPrompt): TPromptCard => {
	const versions = newestFirst(prompt.versions);
	const labelOptions = A.uniq([...D.values(PROMPT_LABEL), ...D.keys(prompt.labels)]);
	const [open, setOpen] = useState<number | null>(null);
	const [label, setLabel] = useState<string>(PROMPT_LABEL.PRODUCTION);
	const [selected, setSelected] = useState<number | null>(null);
	const mutation = useMoveLabel();
	const version = selected ?? A.head(versions)?.version ?? 1;
	return {
		versions,
		labelOptions,
		labelsFor: (target: number): ReadonlyArray<string> =>
			A.map(
				A.filter(D.toPairs(prompt.labels), ([, pointed]) => pointed === target),
				([name]) => name,
			),
		open,
		toggle: (target: number): void => setOpen((current) => (current === target ? null : target)),
		label,
		setLabel: (next: string): void => {
			mutation.reset();
			setLabel(next);
		},
		version,
		setVersion: (next: number): void => {
			mutation.reset();
			setSelected(next);
		},
		move: (): void => mutation.mutate({ name: prompt.name, label, version }),
		mutation,
	};
};
