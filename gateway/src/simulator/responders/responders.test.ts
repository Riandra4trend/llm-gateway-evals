import { CHAT_ROLE } from "@lge/contracts";
import { A, D } from "@mobily/ts-belt";
import { describe, expect, it } from "vitest";
import type { TResponderInput } from "../sim-types";
import { defaultResponder, SIM_TASK_MARKER } from "./index";
import { SIM_BRIEFING } from "./phrases";

const input = (system: string, user: string): TResponderInput => ({
	model: "sim-fast",
	turns: [
		{ role: CHAT_ROLE.SYSTEM, content: system },
		{ role: CHAT_ROLE.USER, content: user },
	],
	jsonMode: false,
	quality: 1,
});

describe("defaultResponder", () => {
	it("tags review sentiment and topic as JSON for batch labelling prompts", () => {
		const reply = defaultResponder(
			input(
				"Beri label sentimen dan topik untuk ulasan berikut.",
				"Pengiriman lama sekali dan kemasan penyok.",
			),
		);
		expect(JSON.parse(reply)).toEqual({ sentiment: "negatif", topic: "pengiriman" });
	});

	it("summarises a code review into numbered points with a note that fits the role", () => {
		const reply = defaultResponder(
			input(
				"Anda reviewer kode senior. Jawab teknis dan ringkas.",
				"Fungsi ini menjumlahkan harga tanpa memeriksa nilai negatif. Apakah ada risiko kebocoran data di log?",
			),
		);
		const lines = reply.split(SIM_BRIEFING.LINE_JOINER);
		expect(lines[0]).toBe(SIM_BRIEFING.HEADER);
		expect(lines[1]?.startsWith("1. Fungsi ini menjumlahkan harga")).toBe(true);
		expect(A.last(lines)).toBe(SIM_BRIEFING.NOTE_CODE);
	});

	it("answers ticket triage prompts with the category and priority JSON the eval suite grades", () => {
		const reply = defaultResponder({
			...input(
				`${SIM_TASK_MARKER.TICKET_TRIAGE} Balas hanya dengan JSON berisi category, priority dan summary.`,
				"Saldo terpotong dua kali saat membayar tagihan.",
			),
			jsonMode: true,
		});
		const parsed = JSON.parse(reply) as Record<string, unknown>;
		expect(A.sort(D.keys(parsed), (left, right) => left.localeCompare(right))).toEqual([
			"category",
			"priority",
			"summary",
		]);
	});
});
