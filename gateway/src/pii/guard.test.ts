import { CHAT_ROLE, PII_KIND, PII_MODE } from "@lge/contracts";
import { describe, expect, it } from "vitest";
import { guardMessages, type TGuardMessage } from "./guard";
import { restoreText } from "./restore";

const user = (content: string): TGuardMessage => ({ role: CHAT_ROLE.USER, content });

describe("guardMessages in tokenise mode", () => {
	const conversation: ReadonlyArray<TGuardMessage> = [
		{ role: CHAT_ROLE.SYSTEM, content: "Anda asisten layanan pelanggan." },
		user("Data saya NIK 3171014501900007, telp 0812-0000-1234."),
		{ role: CHAT_ROLE.ASSISTANT, content: "Baik, data diterima." },
		user("Ulangi NIK 3171014501900007 dan kirim ke rina@contoh.example, nomor +62 812 0000 1234."),
	];

	it("numbers placeholders by first appearance and reuses them for repeated values", () => {
		const outcome = guardMessages(conversation, PII_MODE.TOKENISE);
		expect(outcome.messages[1]?.content).toBe("Data saya NIK [NIK_1], telp [PHONE_1].");
		expect(outcome.messages[3]?.content).toBe("Ulangi NIK [NIK_1] dan kirim ke [EMAIL_1], nomor [PHONE_1].");
		expect(outcome.counts).toEqual({ [PII_KIND.NIK]: 2, [PII_KIND.PHONE]: 2, [PII_KIND.EMAIL]: 1 });
		expect(outcome.vault.get("[NIK_1]")).toBe("3171014501900007");
		expect(outcome.vault.size).toBe(3);
		expect(outcome.blocked).toBe(false);
	});

	it("gives the same placeholders to the same conversation on every turn", () => {
		const first = guardMessages(conversation.slice(0, 2), PII_MODE.TOKENISE);
		const second = guardMessages(conversation, PII_MODE.TOKENISE);
		expect(second.messages[1]?.content).toBe(first.messages[1]?.content);
	});

	it("starts numbering above placeholders that already appear in the input", () => {
		const outcome = guardMessages([user("Template [NIK_1] lalu NIK 3171014501900007")], PII_MODE.TOKENISE);
		expect(outcome.messages[0]?.content).toBe("Template [NIK_1] lalu NIK [NIK_2]");
		expect(outcome.vault.has("[NIK_1]")).toBe(false);
	});

	it("round-trips through restoreText", () => {
		const outcome = guardMessages(conversation, PII_MODE.TOKENISE);
		expect(restoreText(outcome.messages[1]?.content ?? "", outcome.vault)).toBe(conversation[1]?.content);
	});
});

describe("guardMessages in redact and block modes", () => {
	const message = user("Kartu kredit 4111 1111 1111 1111, NPWP 01.234.567.8-901.000");

	it("redacts irreversibly", () => {
		const outcome = guardMessages([message], PII_MODE.REDACT);
		expect(outcome.messages[0]?.content).toBe("Kartu kredit [CARD], NPWP [NPWP]");
		expect(outcome.vault.size).toBe(0);
		expect(outcome.blocked).toBe(false);
	});

	it("blocks and still keeps only redacted text for logging", () => {
		const outcome = guardMessages([message], PII_MODE.BLOCK);
		expect(outcome.blocked).toBe(true);
		expect(outcome.messages[0]?.content).not.toContain("4111");
		expect(outcome.counts).toEqual({ [PII_KIND.CARD]: 1, [PII_KIND.NPWP]: 1 });
	});

	it("passes clean text through untouched", () => {
		const outcome = guardMessages([user("Berapa ongkir Jakarta ke Medan?")], PII_MODE.BLOCK);
		expect(outcome.blocked).toBe(false);
		expect(outcome.findings).toEqual([]);
		expect(outcome.messages[0]?.content).toBe("Berapa ongkir Jakarta ke Medan?");
	});
});
