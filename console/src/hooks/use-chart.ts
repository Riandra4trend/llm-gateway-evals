import { type PointerEvent as ReactPointerEvent, type RefObject, useEffect, useRef, useState } from "react";
import { nearestIndex } from "../lib/chart-geometry";

const FALLBACK_WIDTH = 640;

export const useElementWidth = <T extends HTMLElement>(): { ref: RefObject<T | null>; width: number } => {
	const ref = useRef<T>(null);
	const [width, setWidth] = useState(FALLBACK_WIDTH);
	useEffect(() => {
		const element = ref.current;
		if (element === null) {
			return;
		}
		setWidth(element.clientWidth || FALLBACK_WIDTH);
		const observer = new ResizeObserver((entries) => {
			const entry = entries[0];
			if (entry !== undefined) {
				setWidth(Math.max(1, Math.round(entry.contentRect.width)));
			}
		});
		observer.observe(element);
		return (): void => observer.disconnect();
	}, []);
	return { ref, width };
};

export type THoverIndex = {
	index: number | null;
	onPointerMove: (event: ReactPointerEvent<SVGElement>) => void;
	onPointerLeave: () => void;
	setIndex: (index: number | null) => void;
};

export const useHoverIndex = (left: number, band: number, count: number): THoverIndex => {
	const [index, setIndex] = useState<number | null>(null);
	return {
		index,
		setIndex,
		onPointerMove: (event: ReactPointerEvent<SVGElement>): void => {
			const box = event.currentTarget.getBoundingClientRect();
			setIndex(count === 0 ? null : nearestIndex(event.clientX - box.left, left, band, count));
		},
		onPointerLeave: (): void => setIndex(null),
	};
};
