import { MAX_PLACEHOLDER_LENGTH, PARTIAL_PLACEHOLDER, PLACEHOLDER_PATTERN } from "./placeholder";

export type TStreamRestorer = {
	push: (chunk: string) => string;
	flush: () => string;
};

const OPEN_BRACKET = "[";

export const restoreText = (text: string, vault: ReadonlyMap<string, string>): string =>
	vault.size === 0
		? text
		: text.replace(
				PLACEHOLDER_PATTERN,
				(placeholder: string): string => vault.get(placeholder) ?? placeholder,
			);

const holdBackFrom = (buffer: string): number => {
	const open = buffer.lastIndexOf(OPEN_BRACKET);
	if (open === -1) {
		return buffer.length;
	}
	const tail = buffer.slice(open);
	return tail.length <= MAX_PLACEHOLDER_LENGTH && PARTIAL_PLACEHOLDER.test(tail) ? open : buffer.length;
};

export const createStreamRestorer = (vault: ReadonlyMap<string, string>): TStreamRestorer => {
	let pending = "";
	return {
		push: (chunk: string): string => {
			if (vault.size === 0) {
				return chunk;
			}
			const buffer = pending + chunk;
			const cut = holdBackFrom(buffer);
			pending = buffer.slice(cut);
			return restoreText(buffer.slice(0, cut), vault);
		},
		flush: (): string => {
			const rest = restoreText(pending, vault);
			pending = "";
			return rest;
		},
	};
};
