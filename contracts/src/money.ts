export const MICRO_PER_RUPIAH = 1_000_000;

export const microToRupiah = (micro: number): number => micro / MICRO_PER_RUPIAH;

export const rupiahToMicro = (rupiah: number): number => Math.round(rupiah * MICRO_PER_RUPIAH);

export const tokenCostMicro = (tokens: number, idrPerMillionTokens: number): number =>
	tokens * idrPerMillionTokens;
