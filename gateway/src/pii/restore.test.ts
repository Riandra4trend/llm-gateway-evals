import { A } from "@mobily/ts-belt";
import { describe, expect, it } from "vitest";
import { createStreamRestorer, restoreText } from "./restore";

const vault: ReadonlyMap<string, string> = new Map([
	["[NIK_1]", "3171014501900007"],
	["[PHONE_1]", "0812-0000-1234"],
	["[BANK_ACCOUNT_1]", "1234567890"],
]);

const streamThrough = (chunks: ReadonlyArray<string>): string => {
	const restorer = createStreamRestorer(vault);
	return A.join(A.map(chunks, restorer.push), "") + restorer.flush();
};

describe("restoreText", () => {
	it("restores known placeholders and leaves unknown ones", () => {
		expect(restoreText("NIK [NIK_1], kartu [CARD_7]", vault)).toBe("NIK 3171014501900007, kartu [CARD_7]");
	});
});

describe("createStreamRestorer", () => {
	it("restores placeholders split across chunks", () => {
		const output = streamThrough(["Data [NI", "K_1] sudah ", "diproses. Telp [PHO", "NE_1]."]);
		expect(output).toBe("Data 3171014501900007 sudah diproses. Telp 0812-0000-1234.");
	});

	it("matches whole-text restoration when fed one character at a time", () => {
		const text = "Rekening [BANK_ACCOUNT_1] milik [NIK_1] ([PHONE_1]), catatan [lainnya] [NIK_9].";
		expect(streamThrough([...text])).toBe(restoreText(text, vault));
	});

	it("emits a held fragment that never completes when the stream ends", () => {
		const restorer = createStreamRestorer(vault);
		expect(restorer.push("Status [TODO")).toBe("Status ");
		expect(restorer.flush()).toBe("[TODO");
	});

	it("passes chunks straight through when nothing was tokenised", () => {
		const restorer = createStreamRestorer(new Map());
		expect(restorer.push("Halo [NI")).toBe("Halo [NI");
		expect(restorer.flush()).toBe("");
	});
});
