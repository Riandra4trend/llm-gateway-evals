import { A } from "@mobily/ts-belt";

export type TRandom = () => number;

const PROVINCES: ReadonlyArray<string> = ["31", "32", "33", "34", "35", "36", "51", "61", "64", "73"];
const TEST_CARDS: ReadonlyArray<string> = [
	"4111 1111 1111 1111",
	"5555 5555 5555 4444",
	"4012 8888 8888 1881",
];
const FEMALE_OFFSET = 40;
const DAYS_IN_MONTH: ReadonlyArray<number> = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

export const CITIES: ReadonlyArray<string> = [
	"Jakarta Selatan",
	"Bandung",
	"Surabaya",
	"Medan",
	"Semarang",
	"Makassar",
	"Yogyakarta",
	"Denpasar",
	"Palembang",
	"Balikpapan",
	"Pontianak",
	"Manado",
];

export const PRODUCTS: ReadonlyArray<string> = [
	"kipas angin meja",
	"rice cooker 1 liter",
	"sepatu lari",
	"headset nirkabel",
	"blender kaca",
	"tas ransel",
	"lampu belajar",
	"setrika uap",
];

export const pickFrom = <T>(items: ReadonlyArray<T>, random: TRandom): T =>
	A.getUnsafe(items, Math.min(A.length(items) - 1, Math.floor(random() * A.length(items))));

const digits = (random: TRandom, count: number): string =>
	A.join(
		A.makeWithIndex(count, () => String(Math.floor(random() * 10))),
		"",
	);

const twoDigits = (value: number): string => String(value).padStart(2, "0");

const between = (random: TRandom, low: number, high: number): number =>
	low + Math.floor(random() * (high - low + 1));

export const syntheticNik = (random: TRandom): string => {
	const month = between(random, 1, 12);
	const day = between(random, 1, A.getUnsafe(DAYS_IN_MONTH, month - 1));
	const female = random() < 0.5;
	return (
		pickFrom(PROVINCES, random) +
		twoDigits(between(random, 1, 20)) +
		twoDigits(between(random, 1, 15)) +
		twoDigits(female ? day + FEMALE_OFFSET : day) +
		twoDigits(month) +
		twoDigits(between(random, 70, 99)) +
		String(between(random, 1, 999)).padStart(4, "0")
	);
};

export const syntheticPhone = (random: TRandom): string =>
	random() < 0.5 ? `0812-0000-${digits(random, 4)}` : `+62 813 0000 ${digits(random, 4)}`;

export const syntheticEmail = (random: TRandom): string => `pelanggan${digits(random, 3)}@contoh.example`;

export const syntheticNpwp = (random: TRandom): string =>
	`0${digits(random, 1)}.${digits(random, 3)}.${digits(random, 3)}.${digits(random, 1)}-${digits(random, 3)}.000`;

export const syntheticAccount = (random: TRandom): string => `800${digits(random, 7)}`;

export const syntheticCard = (random: TRandom): string => pickFrom(TEST_CARDS, random);

export const syntheticOrder = (random: TRandom): string => `INV/2026/10/${digits(random, 5)}`;
