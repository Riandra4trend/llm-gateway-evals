import { type RefObject, useEffect, useRef } from "react";

export const useScrollEnd = <T extends HTMLElement>(
	enabled: boolean,
	content: string,
): RefObject<T | null> => {
	const ref = useRef<T>(null);
	useEffect(() => {
		const element = ref.current;
		if (enabled && element !== null && content !== "") {
			element.scrollTop = element.scrollHeight;
		}
	}, [enabled, content]);
	return ref;
};
