export const CLI_MESSAGE = {
	HEADER: "Eval {command}: {dataset} ({cases} cases, {samples} sample per case)",
	BASELINE: "  baseline   {label}  mean {mean}",
	CANDIDATE: "  candidate  {label}  mean {mean}",
	DIFF: "  difference {diff} ({confidence}% CI {low} to {high}, {resamples} resamples, seed {seed})",
	RECORD: "  per case: {wins} better, {losses} worse, {ties} unchanged",
	GRADER: "  {kind}: {baseline} to {candidate} ({diff})",
	GRADER_SUBJECT: "{kind} ({subject})",
	VERDICT_NON_INFERIOR: "  verdict PASS: the candidate is not worse than the baseline by more than {margin}",
	VERDICT_REGRESSION: "  verdict FAIL: the candidate is worse than the baseline by more than {margin}",
	VERDICT_INCONCLUSIVE:
		"  verdict FAIL: the data cannot show the candidate stays within {margin} of the baseline",
	VERDICT_TOO_FEW_CASES: "  verdict FAIL: {cases} cases is below the minimum of {minimum} for this suite",
	REPORT_WRITTEN: "  report written to {path}",
	PUBLISHED: "  report published to the gateway as {id}",
	VARIANT_LABEL: "{prompt} v{version} on {model}",
	USAGE:
		"Usage: npm run evals -- <gate|compare> --dataset <cases.jsonl> --baseline <prompt@label|prompt@vN> --candidate <prompt@label|prompt@vN> [--baseline-model alias] [--candidate-model alias] [--margin 0.02] [--samples 1] [--resamples 2000] [--confidence 0.95] [--seed 42] [--gateway url] [--config path] [--prompts dir] [--out report.json] [--publish]",
	INPUT_ERROR: "Cannot evaluate: {issue} {details}",
	UNEXPECTED_ERROR: "Cannot evaluate: unexpected error, see the log line above",
	PLUS: "+",
} as const;
