import { type KeyboardEvent as ReactKeyboardEvent, type RefObject, useEffect, useRef, useState } from "react";
import { match } from "ts-pattern";
import { DOM_EVENT, KEYBOARD, SHORTCUT } from "../shared/routes";

const EDITABLE = /^(INPUT|TEXTAREA|SELECT)$/;
const SEQUENCE_WINDOW_MS = 1_200;

export const isTyping = (target: EventTarget | null): boolean =>
	target instanceof HTMLElement && (EDITABLE.test(target.tagName) || target.isContentEditable);

export const useEscape = (active: boolean, onEscape: () => void): void => {
	useEffect(() => {
		if (!active) {
			return;
		}
		const onKey = (event: KeyboardEvent): void => {
			if (event.key === KEYBOARD.ESCAPE) {
				onEscape();
			}
		};
		window.addEventListener(DOM_EVENT.KEYDOWN, onKey);
		return (): void => window.removeEventListener(DOM_EVENT.KEYDOWN, onKey);
	}, [active, onEscape]);
};

export const useFocusOnOpen = <T extends HTMLElement>(open: boolean): RefObject<T | null> => {
	const ref = useRef<T>(null);
	useEffect(() => {
		if (open) {
			ref.current?.focus();
		}
	}, [open]);
	return ref;
};

export type TShortcutMap = Readonly<Record<string, () => void>>;

export const useGlobalShortcuts = (sequences: TShortcutMap, singles: TShortcutMap): void => {
	const prefixAt = useRef(0);
	useEffect(() => {
		const onKey = (event: KeyboardEvent): void => {
			if (isTyping(event.target) || event.metaKey || event.ctrlKey || event.altKey) {
				return;
			}
			const now = Date.now();
			const afterPrefix = now - prefixAt.current < SEQUENCE_WINDOW_MS;
			prefixAt.current = event.key === SHORTCUT.PREFIX && !afterPrefix ? now : 0;
			const action = afterPrefix ? sequences[event.key] : singles[event.key];
			if (action !== undefined) {
				event.preventDefault();
				action();
			}
		};
		window.addEventListener(DOM_EVENT.KEYDOWN, onKey);
		return (): void => window.removeEventListener(DOM_EVENT.KEYDOWN, onKey);
	}, [sequences, singles]);
};

export type TRowNavigation = {
	activeIndex: number;
	setActiveIndex: (index: number) => void;
	onKeyDown: (event: ReactKeyboardEvent<HTMLElement>) => void;
};

export const useRowNavigation = (count: number, onOpen: (index: number) => void): TRowNavigation => {
	const [activeIndex, setActiveIndex] = useState(0);
	const clamp = (index: number): number => Math.max(0, Math.min(count - 1, index));
	const onKeyDown = (event: ReactKeyboardEvent<HTMLElement>): void =>
		match(event.key)
			.with(KEYBOARD.ARROW_DOWN, SHORTCUT.DOWN, () => {
				event.preventDefault();
				setActiveIndex(clamp(activeIndex + 1));
			})
			.with(KEYBOARD.ARROW_UP, SHORTCUT.UP, () => {
				event.preventDefault();
				setActiveIndex(clamp(activeIndex - 1));
			})
			.with(KEYBOARD.ENTER, () => {
				event.preventDefault();
				onOpen(activeIndex);
			})
			.otherwise(() => undefined);
	return { activeIndex: clamp(activeIndex), setActiveIndex, onKeyDown };
};
