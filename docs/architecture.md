# Architecture

One Node.js process serves the OpenAI-compatible API, the admin API and the built console. State lives in one SQLite file. The evaluation CLI is a separate program that talks to a gateway, either a running one over HTTP or one it creates in process.

```text
 application ──► POST /v1/chat/completions ──► gateway ──► provider adapters ──► OpenAI | Anthropic | Gemini | Ollama
                                                  │                                  (or the protocol simulator)
 console ◄──────── /admin/* ◄─────────────────────┤
                                                  ▼
                                   SQLite: keys, requests, spans, prompts, eval runs
 evals CLI ──► gateway (HTTP or in process) ──► report ──► exit code, optional --publish
```

## Workspaces

| Workspace | Role |
|---|---|
| `contracts` | Zod schemas and const objects shared by every other workspace, so the console, the CLI and the gateway agree on every wire shape and key |
| `gateway` | Hono app, composition root in `bootstrap/create-gateway.ts`, entry point `server.ts` |
| `evals` | Library and CLI for datasets, graders, statistics and the gate |
| `demo` | Seed that pushes seven days of synthetic traffic through a real gateway on a virtual clock |
| `console` | React single-page app built by Vite into `console/dist`, served by the gateway |
| `e2e` | Playwright smoke and screenshot runs |

## One chat request, end to end

1. **Authenticate**: the bearer secret is hashed with SHA-256 and looked up; a revoked key gets `403 key_revoked`
2. **Validate**: the body is parsed with the contract schema. Unsupported OpenAI fields such as `tools` are refused with `422 unsupported_parameter` instead of being silently dropped
3. **Resolve**: the `model` names an alias the key must be allowed to use. A `prompt` reference is rendered from the registry by label or version, with its variables checked
4. **Rate limit**: two token buckets per key, requests per minute and tokens per minute. The token bucket is charged with the prompt estimate plus `max_tokens` and refunded after the call with the difference to actual usage
5. **Guard**: the PII guard scans every message. Block mode refuses with `422 pii_blocked`; redact mode replaces values with a type label; tokenise mode swaps them for numbered placeholders kept in a per-request vault
6. **Cache**: deterministic requests (temperature 0, cache enabled on the key, no `x-gateway-cache-control: no-store`) are looked up by a hash of the guarded messages and parameters, scoped to the team
7. **Reserve budget**: the worst case across the whole fallback chain (input estimate times the input price plus `max_tokens` times the output price) is reserved against the key's monthly Rupiah budget; a model without a price fails closed
8. **Route**: targets are tried in order under a request deadline (section below)
9. **Respond**: placeholders in the answer are restored for the caller, in streaming too, where a partial placeholder split across chunks is held back until it completes
10. **Settle and meter**: the reservation is replaced by the actual cost from provider usage (or an estimate flagged as such), the request row and its spans are written to SQLite, and the Prometheus counters move

Every step runs inside a span, and the request row stores only the guarded prompt and answer previews (head and tail of long prompts, so the latest turn stays visible).

## Routing and failover

Aliases are defined in `gateway/config/gateway.json`, for example `chat-default`: `openai-sim/sim-fast`, then `anthropic-sim/sim-balanced`, then `gemini-sim/sim-flash`.

- **Circuit breaker per provider**: a window of the last 20 calls opens the circuit when at least 5 calls were made and half of them failed. After 30 s one probe call is let through; success closes the circuit, failure reopens it. An open circuit is skipped without spending an attempt
- **Retries** stay on the same provider for retryable failures (timeouts, 5xx, 429, overload), with full-jitter exponential backoff between 250 ms and 2 s that honours `Retry-After`. A `400` from a provider is the caller's fault and never fails over
- **Deadlines**: each attempt has its own timeout and first-token timeout, all bounded by the request deadline (30 s by default, up to 120 s with `x-gateway-timeout-ms`)
- **Streaming commits at the first token**. Before it, a failed attempt can fail over invisibly. After it, a failure ends the stream with an in-band `stream_interrupted` error event, because a client cannot unsee tokens. A stream that stops sending for longer than the idle timeout counts as stalled

All of this runs on an injected `TClock`. Tests and the seed use a virtual clock that advances when every pending timer is the next thing to happen, so a seven-day seed with breaker cooldowns and backoff runs in under a minute and every test is deterministic.

## Providers and the simulator

Each adapter (`gateway/src/providers/`) translates the OpenAI-shaped request into the vendor's format and parses its responses: OpenAI Chat Completions and its SSE stream, Anthropic Messages with named SSE events, Gemini `generateContent` and `streamGenerateContent` (SSE with CRLF line endings), and Ollama `/api/chat` with NDJSON. The simulator (`gateway/src/simulator/`) is an in-process `fetch` that answers in those exact wire formats, with latency profiles per model and a fault plan (server errors, rate limits with `Retry-After`, overload, hangs, slow starts and mid-stream stalls) that the demo uses to stage incidents. A scripted fake provider is used by unit tests that need precise control.

## Money

All amounts are integers in micro-Rupiah (one millionth of a Rupiah), so no floating point enters a budget comparison. Prices are Rupiah per million tokens per model. The budget month follows the WIB calendar (UTC+7).

## PII guard

Detection is pattern plus validation, not keyword search:

- **NIK**: 16 digits whose first two form one of the 38 province codes, then a plausible regency (01 to 79) and district, a valid DDMMYY birth date where women add 40 to the day, and a non-zero serial
- **NPWP**: the dotted 15-digit format, or 15 and 16-digit forms after an NPWP keyword
- **Phones**: `+62`, `62` and `08` mobile numbers with spaces, dots or hyphens
- **Cards**: 13 to 19 digits that pass the Luhn check and have a known issuer prefix or a card keyword; a 16-digit number that is both a valid NIK and a valid card is treated as a card
- **Bank accounts**: 8 to 18 digits after rekening, no. rek, account or virtual account
- **Email** addresses

Tokenise mode numbers placeholders by first appearance (`[PHONE_1]`, `[PHONE_2]`), gives the same value the same placeholder (phones compared in canonical form), and starts above any placeholder number already present in the text. Names and street addresses are not detected; `docs/status.md` lists that gap.

## Observability

- **Logs**: one JSON object per line with `ts`, `level`, `service`, `version`, `env`, `msg` and `request_id`; secrets, authorization headers and message bodies are redacted
- **Traces**: spans follow the OpenTelemetry GenAI attribute names (`gen_ai.request.model`, `gen_ai.usage.input_tokens`) and accept an incoming W3C `traceparent`. They are stored in SQLite and drawn as a waterfall in the console
- **Metrics**: `GET /metrics` serves Prometheus text from a small in-process registry: requests by status, provider attempts by outcome, tokens, cost in Rupiah, cache lookups, PII detections, rate limiting, breaker transitions and request duration histograms

## Evaluations

A suite file next to each JSONL dataset names the prompt, the default alias, the graders with their weights and the minimum number of cases. Each case is run once (or `--samples` times) for the baseline and the candidate, through the gateway with temperature 0, no cache and no failover, so a fallback cannot hide a regression. A case score is the weighted mean of its grader scores.

The comparison is paired: for each case the difference candidate minus baseline, then a seeded bootstrap (2,000 resamples by default) of the mean difference gives a 95% percentile interval. The gate is a non-inferiority test with a margin (0.02 by default):

| Result | Rule | Exit code |
|---|---|---|
| Pass | lower end of the interval at or above minus the margin | 0 |
| Fail, regression | upper end below minus the margin | 1 |
| Fail, inconclusive | anything in between | 1 |
| Fail, too few cases | fewer cases than the suite minimum | 1 |
| Cannot evaluate | invalid input, unknown prompt, gateway unreachable | 2 |

The LLM judge grader asks the `judge` alias for a 1 to 5 score against a rubric and parses a strict JSON verdict; in tests and in the demo the judge is the simulator's deterministic judge.

## Storage

SQLite through `node:sqlite` with WAL, forward-only migrations in `gateway/src/platform/migrations.ts`. Tables: `api_keys` (hashed secrets only), `requests`, `spans`, `prompts`, `prompt_versions`, `prompt_labels` and `eval_runs`. The rate-limit buckets, breaker windows and the cache are in memory, so they reset on restart; `docs/status.md` covers what that means for running more than one instance.
