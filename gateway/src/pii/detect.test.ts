import { PII_CONFIDENCE, PII_KIND, PII_REASON } from "@lge/contracts";
import { A } from "@mobily/ts-belt";
import { describe, expect, it } from "vitest";
import { passesLuhn } from "./card";
import { detectPii } from "./detect";
import { isValidNikStructure } from "./nik";

const kindsIn = (text: string): ReadonlyArray<string> => A.map(detectPii(text), (found) => found.kind);

describe("NIK structural validation", () => {
	it.each([
		["3171014501900007", true],
		["3273012006850002", true],
		["3273012902840002", true],
		["9971012006850002", false],
		["3200012006850002", false],
		["3273002006850002", false],
		["3273013102850002", false],
		["3273012913850002", false],
		["3273012006850000", false],
		["3273012902850002", false],
		["3273017202900002", false],
		["327301200685000", false],
	])("treats %s as valid=%s", (digits, expected) => {
		expect(isValidNikStructure(digits)).toBe(expected);
	});
});

describe("detectPii", () => {
	it("finds a NIK after its keyword with high confidence and exact offsets", () => {
		const text = "Mohon cek pelanggan dengan NIK 3171014501900007 untuk klaim.";
		const [found] = detectPii(text);
		expect(found?.kind).toBe(PII_KIND.NIK);
		expect(found?.confidence).toBe(PII_CONFIDENCE.HIGH);
		expect(found?.reason).toBe(PII_REASON.NIK_KEYWORD);
		expect(text.slice(found?.start, found?.end)).toBe("3171014501900007");
	});

	it("accepts a grouped NIK and rejects a 16 digit number with no valid structure", () => {
		expect(kindsIn("KTP: 3171 0145 0190 0007")).toEqual([PII_KIND.NIK]);
		expect(kindsIn("Nomor pesanan 9971012006850002 sudah dikirim")).toEqual([]);
	});

	it("finds mobile numbers in 08 and +62 form and +62 landlines", () => {
		const text = "Hubungi 0812-0000-1234, +62 812 0000 5678 atau kantor +62 21 5550 0123.";
		expect(kindsIn(text)).toEqual([PII_KIND.PHONE, PII_KIND.PHONE, PII_KIND.PHONE]);
	});

	it("finds e-mail addresses", () => {
		expect(kindsIn("Kirim ke rina.wulandari@contoh.example ya")).toEqual([PII_KIND.EMAIL]);
	});

	it("needs the Luhn check for card numbers", () => {
		expect(passesLuhn("4111111111111111")).toBe(true);
		expect(passesLuhn("4111111111111112")).toBe(false);
		expect(kindsIn("kartu kredit 4111 1111 1111 1111")).toEqual([PII_KIND.CARD]);
		expect(kindsIn("kartu kredit 4111 1111 1111 1112")).toEqual([]);
	});

	it("reports a Luhn-valid number without a keyword only when its issuer prefix is known", () => {
		expect(detectPii("ref 5555 5555 5555 4444")[0]?.confidence).toBe(PII_CONFIDENCE.MEDIUM);
		expect(passesLuhn("8000000000000003")).toBe(true);
		expect(kindsIn("ref 8000 0000 0000 0003")).toEqual([]);
	});

	it("labels a number that is both a valid NIK and a Luhn-valid card by its keyword", () => {
		const ambiguous = "5171012006900002";
		expect(isValidNikStructure(ambiguous)).toBe(true);
		expect(passesLuhn(ambiguous)).toBe(true);
		expect(kindsIn(`NIK ${ambiguous}`)).toEqual([PII_KIND.NIK]);
		expect(kindsIn(`kartu ${ambiguous}`)).toEqual([PII_KIND.CARD]);
		expect(kindsIn(`nomor ${ambiguous}`)).toEqual([PII_KIND.CARD]);
	});

	it("finds a formatted NPWP anywhere and a digit-only NPWP only after its keyword", () => {
		expect(kindsIn("NPWP 01.234.567.8-901.000")).toEqual([PII_KIND.NPWP]);
		expect(kindsIn("npwp: 012345678901000")).toEqual([PII_KIND.NPWP]);
		expect(kindsIn("npwp baru 0012345678901000")).toEqual([PII_KIND.NPWP]);
		expect(kindsIn("kode 012345678901000")).toEqual([]);
	});

	it("finds a bank account number only after a bank keyword", () => {
		const text = "Transfer ke rekening Bank Demo 1234567890 a.n. Budi";
		const [found] = detectPii(text);
		expect(found?.kind).toBe(PII_KIND.BANK_ACCOUNT);
		expect(text.slice(found?.start, found?.end)).toBe("1234567890");
		expect(kindsIn("Invoice 1234567890 sudah lunas")).toEqual([]);
	});

	it("returns non-overlapping findings in text order", () => {
		const text = "NIK 3273012006850002, telp 0812-0000-9876, email budi@contoh.example, VA 8808123456789012";
		const found = detectPii(text);
		expect(A.map(found, (item) => item.kind)).toEqual([
			PII_KIND.NIK,
			PII_KIND.PHONE,
			PII_KIND.EMAIL,
			PII_KIND.BANK_ACCOUNT,
		]);
		A.forEach(found, (item) => {
			expect(text.slice(item.start, item.end)).toBe(item.value);
		});
	});
});
