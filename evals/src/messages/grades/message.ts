export const GRADE_MESSAGE = {
	EXPECTED_GOT: "expected {expected}, got {actual}",
	PATTERN_EXPECTED: "pattern {pattern} should match",
	PATTERN_FORBIDDEN: "pattern {pattern} should not match",
	NOT_JSON: "output is not a JSON document",
	SCHEMA_OK: "valid against the schema",
	SCHEMA_ERROR: "{path} {message}",
	CITATIONS_OK: "cites {found}",
	CITATIONS_MISSING: "missing {missing}",
	CITATIONS_UNKNOWN: "cites unknown source {unknown}",
	JUDGE_SCORE: "{score}/5: {reason}",
	JUDGE_UNPARSEABLE: "judge answer was not a score",
	TARGET_ERROR: "the gateway returned {code}",
	NOTHING: "-",
	LIST_JOINER: ", ",
	ROOT_PATH: "/",
} as const;

export const fillMessage = (template: string, values: Readonly<Record<string, string | number>>): string =>
	template.replace(/\{(\w+)\}/g, (whole: string, key: string): string =>
		values[key] === undefined ? whole : String(values[key]),
	);
