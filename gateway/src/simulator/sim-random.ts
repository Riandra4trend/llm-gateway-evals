const FNV_OFFSET = 0x811c9dc5;
const FNV_PRIME = 0x01000193;
const UINT32 = 0x1_0000_0000;

export const hash32 = (text: string): number => {
	let hash = FNV_OFFSET;
	for (const char of text) {
		hash ^= char.codePointAt(0) ?? 0;
		hash = Math.imul(hash, FNV_PRIME) >>> 0;
	}
	return hash >>> 0;
};

export const hashUnit = (text: string): number => hash32(text) / UINT32;

export const createRandom = (seed: number): (() => number) => {
	let state = seed >>> 0;
	return (): number => {
		state = (state + 0x6d2b79f5) >>> 0;
		let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
		mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
		return ((mixed ^ (mixed >>> 14)) >>> 0) / UINT32;
	};
};

export const pick = <T>(items: ReadonlyArray<T>, unit: number): T => {
	const item = items[Math.min(items.length - 1, Math.floor(unit * items.length))];
	if (item === undefined) {
		throw new RangeError();
	}
	return item;
};
