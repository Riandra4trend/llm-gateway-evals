import { useEffect, useState } from "react";

export const useDebounced = <T>(value: T, delayMs: number): T => {
	const [debounced, setDebounced] = useState(value);
	useEffect(() => {
		const timer = window.setTimeout(() => setDebounced(value), delayMs);
		return (): void => window.clearTimeout(timer);
	}, [value, delayMs]);
	return debounced;
};
