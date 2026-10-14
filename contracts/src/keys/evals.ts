export const GRADER_KIND = {
	EXACT: "exact",
	REGEX: "regex",
	JSON_SCHEMA: "json_schema",
	CITATION: "citation",
	LLM_JUDGE: "llm_judge",
} as const;
export type TGraderKind = (typeof GRADER_KIND)[keyof typeof GRADER_KIND];

export const GATE_VERDICT = {
	PASS: "pass",
	FAIL: "fail",
} as const;
export type TGateVerdict = (typeof GATE_VERDICT)[keyof typeof GATE_VERDICT];

export const GATE_REASON = {
	NON_INFERIOR: "non_inferior",
	REGRESSION: "regression",
	INCONCLUSIVE: "inconclusive",
	TOO_FEW_CASES: "too_few_cases",
} as const;
export type TGateReason = (typeof GATE_REASON)[keyof typeof GATE_REASON];

export const GRADE_NOTE = {
	MATCH: "match",
	MISMATCH: "mismatch",
	PATTERN_FOUND: "pattern_found",
	PATTERN_MISSING: "pattern_missing",
	INVALID_JSON: "invalid_json",
	SCHEMA_VALID: "schema_valid",
	SCHEMA_INVALID: "schema_invalid",
	CITATIONS_COMPLETE: "citations_complete",
	CITATIONS_MISSING: "citations_missing",
	CITATIONS_UNKNOWN: "citations_unknown",
	JUDGE_SCORED: "judge_scored",
	JUDGE_UNPARSEABLE: "judge_unparseable",
	TARGET_ERROR: "target_error",
} as const;
export type TGradeNote = (typeof GRADE_NOTE)[keyof typeof GRADE_NOTE];
