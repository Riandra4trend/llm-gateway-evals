import { CHAT_ROLE, PII_MODE } from "@lge/contracts";
import { A, D, G } from "@mobily/ts-belt";
import { match, P } from "ts-pattern";
import { guardMessages } from "../pii/guard";

export const REDACTED = "[REDACTED]";
export const TRUNCATED = "[TRUNCATED]";

const MAX_DEPTH = 6;
const MAX_ARRAY_ITEMS = 50;

const SENSITIVE_KEYS: ReadonlySet<string> = new Set([
	"authorization",
	"apikey",
	"xapikey",
	"admintoken",
	"secret",
	"token",
	"accesstoken",
	"refreshtoken",
	"password",
	"cookie",
	"setcookie",
	"prompt",
	"content",
	"messages",
	"body",
	"email",
	"phone",
	"nik",
	"npwp",
]);

const SECRET_PATTERNS: ReadonlyArray<RegExp> = [
	/Bearer\s+[A-Za-z0-9._~+/=-]+/g,
	/lge_[A-Za-z0-9_-]{8,}/g,
	/sk-[A-Za-z0-9_-]{8,}/g,
];

const normaliseKey = (key: string): string => key.toLowerCase().replace(/[^a-z]/g, "");

export const redactString = (value: string): string => {
	const withoutSecrets = A.reduce(SECRET_PATTERNS, value, (text, pattern) => text.replace(pattern, REDACTED));
	return (
		guardMessages([{ role: CHAT_ROLE.USER, content: withoutSecrets }], PII_MODE.REDACT).messages[0]
			?.content ?? ""
	);
};

const redactError = (error: Error): Record<string, unknown> => ({
	name: error.name,
	message: redactString(error.message),
});

export const redactValue = (value: unknown, depth = 0): unknown =>
	match(value)
		.when(
			() => depth > MAX_DEPTH,
			() => TRUNCATED,
		)
		.with(P.string, (text) => redactString(text))
		.when(G.isError, (error) => redactError(error))
		.when(G.isArray, (items) =>
			A.map(A.take(items as ReadonlyArray<unknown>, MAX_ARRAY_ITEMS), (item) => redactValue(item, depth + 1)),
		)
		.when(G.isObject, (record) => redactFields(record as Record<string, unknown>, depth + 1))
		.otherwise((other) => other);

export const redactFields = (fields: Readonly<Record<string, unknown>>, depth = 0): Record<string, unknown> =>
	D.fromPairs(
		A.map(D.toPairs(fields as Record<string, unknown>), ([key, value]): readonly [string, unknown] => [
			key,
			SENSITIVE_KEYS.has(normaliseKey(key)) ? REDACTED : redactValue(value, depth),
		]),
	);
