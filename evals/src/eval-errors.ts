export const EVAL_ISSUE = {
	INVALID_JSON: "invalid_json",
	INVALID_CASE: "invalid_case",
	DUPLICATE_ID: "duplicate_case_id",
	UNKNOWN_VARIANT: "unknown_variant",
	MISSING_ARGUMENT: "missing_argument",
	UNKNOWN_COMMAND: "unknown_command",
	GATEWAY_REFUSED: "gateway_refused",
} as const;
export type TEvalIssue = (typeof EVAL_ISSUE)[keyof typeof EVAL_ISSUE];

export class EEvalInput extends Error {
	readonly issue: TEvalIssue;
	readonly details: Readonly<Record<string, unknown>>;

	constructor(issue: TEvalIssue, details: Readonly<Record<string, unknown>> = {}) {
		super(issue);
		this.name = new.target.name;
		this.issue = issue;
		this.details = details;
	}
}
