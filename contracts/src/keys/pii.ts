export const PII_KIND = {
	NIK: "nik",
	NPWP: "npwp",
	PHONE: "phone",
	EMAIL: "email",
	CARD: "card",
	BANK_ACCOUNT: "bank_account",
} as const;
export type TPiiKind = (typeof PII_KIND)[keyof typeof PII_KIND];

export const PII_MODE = {
	BLOCK: "block",
	REDACT: "redact",
	TOKENISE: "tokenise",
} as const;
export type TPiiMode = (typeof PII_MODE)[keyof typeof PII_MODE];

export const PII_CONFIDENCE = {
	HIGH: "high",
	MEDIUM: "medium",
} as const;
export type TPiiConfidence = (typeof PII_CONFIDENCE)[keyof typeof PII_CONFIDENCE];

export const PII_REASON = {
	NIK_STRUCTURE: "nik_structure",
	NIK_KEYWORD: "nik_keyword",
	NPWP_FORMAT: "npwp_format",
	NPWP_KEYWORD: "npwp_keyword",
	PHONE_FORMAT: "phone_format",
	EMAIL_FORMAT: "email_format",
	CARD_LUHN: "card_luhn",
	CARD_KEYWORD: "card_keyword",
	BANK_KEYWORD: "bank_keyword",
} as const;
export type TPiiReason = (typeof PII_REASON)[keyof typeof PII_REASON];
