export const GUARD_MESSAGE = {
	TITLE: "PII guard",
	SUBTITLE: "Try the detector on any text. Nothing typed here is stored or sent to a model.",
	INPUT: "Text",
	MODE: "Mode",
	OUTPUT: "What a provider would receive",
	BLOCKED: "Blocked: a key in block mode refuses this request with 422 pii_blocked",
	CLEAN: "No personal data found. The text would leave unchanged.",
	FINDINGS: "Findings",
	COLUMN_KIND: "Kind",
	COLUMN_TEXT: "Matched text",
	COLUMN_REPLACEMENT: "Replaced with",
	COLUMN_CONFIDENCE: "Confidence",
	COLUMN_REASON: "Why",
	SAMPLE: "Load sample",
	CLEAR: "Clear",
	RULES_TITLE: "What the guard detects",
	RULE_NIK:
		"NIK: 16 digits with a real province code, plausible regency and district, a valid birth date (women +40 on the day) and a non-zero serial",
	RULE_NPWP: "NPWP: the dotted 15-digit format anywhere, or 15 and 16 digit forms after an NPWP keyword",
	RULE_PHONE: "Phones: +62 numbers and 08 mobile numbers, with spaces, dots or hyphens",
	RULE_EMAIL: "Email addresses",
	RULE_CARD:
		"Cards: 13 to 19 digits that pass the Luhn check and carry a known issuer prefix or a card keyword",
	RULE_BANK: "Bank accounts: 8 to 18 digits after rekening, no. rek, account or virtual account",
	RULE_LIMIT: "Not detected: names and street addresses in free text",
	SAMPLE_TEXT:
		"Halo, saya mau klaim garansi. NIK saya 3171014501900007, NPWP 01.234.567.8-901.000, HP 0812-0000-1234 atau +62 813 0000 5678. Email rina.w@contoh.example. Refund ke rekening Bank Demo 8001234567 saja, jangan ke kartu kredit 4111 1111 1111 1111.",
} as const;
