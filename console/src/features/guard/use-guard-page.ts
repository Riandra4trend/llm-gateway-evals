import { PII_MODE, type TPiiMode, type TPiiPreview } from "@lge/contracts";
import type { UseQueryResult } from "@tanstack/react-query";
import { useState } from "react";
import { useDebounced } from "../../hooks/use-debounced";
import { usePiiPreview } from "../../hooks/use-quality";
import { isPiiMode } from "../../lib/pii-modes";
import { GUARD_MESSAGE } from "../../messages/guard/message";

export type TGuardPage = {
	text: string;
	setText: (text: string) => void;
	mode: TPiiMode;
	setMode: (mode: string) => void;
	loadSample: () => void;
	clear: () => void;
	preview: UseQueryResult<TPiiPreview>;
	previewedText: string;
};

const PREVIEW_DEBOUNCE_MS = 200;

export const useGuardPage = (): TGuardPage => {
	const [text, setText] = useState<string>(GUARD_MESSAGE.SAMPLE_TEXT);
	const [mode, setModeState] = useState<TPiiMode>(PII_MODE.TOKENISE);
	const previewedText = useDebounced(text, PREVIEW_DEBOUNCE_MS);
	return {
		text,
		setText,
		mode,
		setMode: (next: string): void => {
			if (isPiiMode(next)) {
				setModeState(next);
			}
		},
		loadSample: (): void => setText(GUARD_MESSAGE.SAMPLE_TEXT),
		clear: (): void => setText(""),
		preview: usePiiPreview({ text: previewedText, mode }),
		previewedText,
	};
};
