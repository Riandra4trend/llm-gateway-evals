import { A } from "@mobily/ts-belt";

export const DATA_END_RADIUS = 4;
export const MAX_BAR_WIDTH = 24;
export const SURFACE_GAP = 2;

const STEP_FACTORS: ReadonlyArray<number> = [1, 2, 5, 10];

export const tickValues = (max: number, target: number): ReadonlyArray<number> => {
	const safeMax = max > 0 ? max : 1;
	const raw = safeMax / target;
	const base = 10 ** Math.floor(Math.log10(raw));
	const step = (A.find(STEP_FACTORS, (factor) => raw / base <= factor) ?? 10) * base;
	return A.makeWithIndex(Math.max(1, Math.ceil(safeMax / step - 1e-9)) + 1, (index) => index * step);
};

const MIN_LABEL_SPACING_PX = 44;

export const labelStep = (requested: number, count: number, plotWidth: number): number => {
	const band = plotWidth / Math.max(1, count);
	const needed = Math.ceil(MIN_LABEL_SPACING_PX / Math.max(1, band));
	const multiple = Math.ceil(Math.max(needed, requested) / Math.max(1, requested));
	return Math.max(1, requested) * multiple;
};

export const scaleLinear =
	(domainMax: number, rangeMax: number) =>
	(value: number): number =>
		domainMax === 0 ? 0 : (value / domainMax) * rangeMax;

export const topRoundedBar = (
	x: number,
	y: number,
	width: number,
	height: number,
	radius: number,
): string => {
	const r = Math.max(0, Math.min(radius, width / 2, height));
	return `M${x},${y + height} V${y + r} Q${x},${y} ${x + r},${y} H${x + width - r} Q${x + width},${y} ${x + width},${y + r} V${y + height} Z`;
};

export const rightRoundedBar = (
	x: number,
	y: number,
	width: number,
	height: number,
	radius: number,
): string => {
	const r = Math.max(0, Math.min(radius, height / 2, width));
	return `M${x},${y} H${x + width - r} Q${x + width},${y} ${x + width},${y + r} V${y + height - r} Q${x + width},${y + height} ${x + width - r},${y + height} H${x} Z`;
};

export const linePath = (points: ReadonlyArray<readonly [number, number] | null>): string =>
	A.reduce(points, { path: "", pen: false }, (state, point) =>
		point === null
			? { ...state, pen: false }
			: { path: `${state.path}${state.pen ? "L" : "M"}${point[0]},${point[1]} `, pen: true },
	).path.trim();

export const nearestIndex = (offsetX: number, left: number, band: number, count: number): number =>
	Math.max(0, Math.min(count - 1, Math.floor((offsetX - left) / band)));
