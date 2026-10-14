import { useState } from "react";

const COPIED_MS = 1_500;

export type TCopy = {
	copied: boolean;
	copy: () => void;
};

export const useCopy = (value: string): TCopy => {
	const [copied, setCopied] = useState(false);
	const copy = (): void => {
		navigator.clipboard
			.writeText(value)
			.then(() => {
				setCopied(true);
				window.setTimeout(() => setCopied(false), COPIED_MS);
			})
			.catch(() => setCopied(false));
	};
	return { copied, copy };
};
