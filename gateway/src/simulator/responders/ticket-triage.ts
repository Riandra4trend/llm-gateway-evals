import { A, D } from "@mobily/ts-belt";
import { match } from "ts-pattern";
import { hashUnit } from "../sim-random";
import type { TResponderInput } from "../sim-types";
import { SIM_INSTRUCTION, SIM_TRIAGE } from "./phrases";
import { fill, lastUserText, systemText } from "./text-tools";

export const TICKET_CATEGORY = {
	BILLING: "billing",
	DELIVERY: "delivery",
	ACCOUNT: "account",
	TECHNICAL: "technical",
	OTHER: "other",
} as const;
type TTicketCategory = (typeof TICKET_CATEGORY)[keyof typeof TICKET_CATEGORY];

export const TICKET_PRIORITY = { HIGH: "high", NORMAL: "normal", LOW: "low" } as const;
type TTicketPriority = (typeof TICKET_PRIORITY)[keyof typeof TICKET_PRIORITY];

const CATEGORY_KEYWORDS: Readonly<
	Record<Exclude<TTicketCategory, typeof TICKET_CATEGORY.OTHER>, ReadonlyArray<string>>
> = {
	[TICKET_CATEGORY.BILLING]: [
		"tagihan",
		"bayar",
		"pembayaran",
		"refund",
		"dana",
		"saldo",
		"terpotong",
		"cicilan",
	],
	[TICKET_CATEGORY.DELIVERY]: ["kirim", "paket", "kurir", "resi", "pengiriman", "alamat", "ekspedisi"],
	[TICKET_CATEGORY.ACCOUNT]: ["akun", "password", "sandi", "login", "masuk", "otp", "verifikasi"],
	[TICKET_CATEGORY.TECHNICAL]: ["aplikasi", "error", "crash", "lambat", "gagal", "bug", "layar"],
};
const HIGH_PRIORITY = ["segera", "darurat", "dua kali", "hilang", "penipuan", "tidak bisa", "mendesak"];
const LOW_PRIORITY = ["tanya", "info", "kapan", "bagaimana cara"];
const ROTATION: ReadonlyArray<TTicketCategory> = [
	TICKET_CATEGORY.BILLING,
	TICKET_CATEGORY.DELIVERY,
	TICKET_CATEGORY.ACCOUNT,
	TICKET_CATEGORY.TECHNICAL,
	TICKET_CATEGORY.OTHER,
];
const SUMMARY_WORDS = 8;
const WRAP_PROBABILITY = 0.45;

const hits = (text: string, words: ReadonlyArray<string>): number =>
	A.length(A.filter(words, (word) => text.includes(word)));

const categoryOf = (text: string): TTicketCategory => {
	const scored = A.sortBy(
		A.map(D.toPairs(CATEGORY_KEYWORDS), ([category, words]) => ({ category, score: hits(text, words) })),
		(entry) => -entry.score,
	);
	const best = A.head(scored);
	return best === undefined || best === null || best.score === 0
		? TICKET_CATEGORY.OTHER
		: (best.category as TTicketCategory);
};

const priorityOf = (text: string): TTicketPriority =>
	match(text)
		.when(
			(value) => hits(value, HIGH_PRIORITY) > 0,
			() => TICKET_PRIORITY.HIGH,
		)
		.when(
			(value) => hits(value, LOW_PRIORITY) > 0,
			() => TICKET_PRIORITY.LOW,
		)
		.otherwise(() => TICKET_PRIORITY.NORMAL);

const mistaken = (category: TTicketCategory): TTicketCategory =>
	A.get(ROTATION, ((A.getIndexBy(ROTATION, (entry) => entry === category) ?? 0) + 1) % ROTATION.length) ??
	TICKET_CATEGORY.OTHER;

export const ticketTriageReply = (input: TResponderInput): string => {
	const ticket = lastUserText(input.turns);
	const lower = ticket.toLowerCase();
	const system = systemText(input.turns).toLowerCase();
	const correct = categoryOf(lower);
	const category = hashUnit(`${input.model}|${ticket}`) < input.quality ? correct : mistaken(correct);
	const priority = priorityOf(lower);
	const summary = A.join(A.take(ticket.split(/\s+/), SUMMARY_WORDS), " ") + SIM_TRIAGE.SUMMARY_SUFFIX;
	const json = JSON.stringify({ category, priority, summary });
	return match(system)
		.when(
			(value) => input.jsonMode || value.includes(SIM_INSTRUCTION.JSON_ONLY),
			() => json,
		)
		.when(
			(value) => value.includes(SIM_INSTRUCTION.JSON),
			() => (hashUnit(`${ticket}|wrap`) < WRAP_PROBABILITY ? SIM_TRIAGE.WRAPPED_PREFIX + json : json),
		)
		.otherwise(() => fill(SIM_TRIAGE.PROSE, { category, priority, summary }));
};
