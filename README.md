# Model Gateway and Evals

An OpenAI-compatible gateway that sits between internal applications and model providers, plus an evaluation harness that decides whether a prompt or model change may ship. Built by Weaveward as a working prototype for Indonesian teams: budgets are in Rupiah, the PII guard knows NIK, NPWP and +62 phone numbers, and the demo data is in Bahasa Indonesia.

Everything runs offline. Providers are reached through adapters, and a built-in protocol simulator speaks the OpenAI, Anthropic, Gemini and Ollama wire formats so the whole system, tests included, works without API keys, Docker or a GPU. All keys, teams, customers and identifiers in the demo are synthetic, and the simulated providers are named `*-sim` on `.invalid` hosts so nothing can be mistaken for a production integration.

![Overview of traffic, latency, spend and provider health](docs/screenshots/01-overview-traffic.png)

## What it does

**Gateway** (`gateway/`)

- `POST /v1/chat/completions` in the OpenAI format, streaming (server-sent events ending in `data: [DONE]`) or not, for any OpenAI SDK pointed at the gateway's base URL
- Model aliases with fallback chains across providers, per-provider circuit breakers (failure-rate window, half-open probe), retries with full-jitter backoff that honour `Retry-After`, per-attempt and per-request deadlines, and failover only before the first token is sent
- Per-key limits: requests and tokens per minute (token buckets), allowed aliases, and a monthly Rupiah budget with a worst-case reservation before the call and reconciliation to actual usage after it
- PII guard for Indonesian identifiers: NIK with structural validation (province, regency, district, birth date with the +40 rule for women, serial), NPWP, +62 and 08 phone numbers, email, Luhn-checked cards and bank accounts after a keyword. Per key it blocks, redacts, or tokenises into numbered placeholders that are restored in the answer, streaming included
- Exact-match cache for deterministic requests (temperature 0), scoped per team, with a TTL, storing guarded text only
- Metering to SQLite (one row per request with tokens, cost, latency, time to first token, attempts and guard counts), OpenTelemetry-style spans per step and provider attempt with W3C `traceparent` support, Prometheus text at `GET /metrics`, structured JSON logs with redaction, and `GET /health` naming the version
- Prompt registry with versions and labels (`production`, `staging`), referenced from a request as `{"prompt": {"name": "ticket-triage", "label": "production", "variables": {...}}}`

**Evaluations** (`evals/`)

- JSONL datasets with a suite file next to each: exact match, regex, JSON schema, citation and LLM-as-judge graders with weights
- Paired comparison of a baseline and a candidate (prompt version, label or model), a seeded paired bootstrap for the confidence interval, and a non-inferiority gate
- A CLI that exits 0 on pass, 1 on fail and 2 when it cannot evaluate, so CI can block a release; `--publish` sends the report to the console

**Console** (`console/`, served by the gateway at `/`)

- Overview of traffic, latency, spend by team, models in use and provider health
- Request log with filters, keyboard navigation and a detail drawer showing the trace, the guarded prompt and the stored answer
- Keys and budgets: create, edit and revoke keys, with Rupiah budget meters
- Routing: providers, breakers, alias chains with prices, and a test request through the full pipeline
- Evaluations: runs with their gate decision, confidence intervals per grader and case-by-case output comparison
- Prompts with versions and labels, and a PII guard playground

## Quick start

Requirements: Node.js 24 or newer and npm. Nothing else.

```sh
npm install
npm run env      # writes .env with a random ADMIN_TOKEN (never committed)
npm run build    # console, gateway bundle and eval CLI
npm run seed     # seven days of synthetic traffic, about 45 s on a laptop
npm run start    # http://127.0.0.1:8787
```

Open `http://127.0.0.1:8787` and sign in with the `ADMIN_TOKEN` from `.env`. `npm run demo` does build, seed and start in one go. With `make` installed, `make help` lists the same steps.

For development, run `npm run dev:gateway` (reloads on change, port 8787) and `npm run dev:console` (Vite on port 5173, proxying API calls to the gateway).

A `Dockerfile` and `compose.yml` package the built gateway and console into one image with the SQLite file on a volume (`docker compose up --build` after `npm run env`). They are validated with `docker compose config`; the image has not been built or run as part of this prototype.

## Calling the gateway

Create a key in the console (Keys and budgets, Create key) or through the admin API, then call it like OpenAI:

```sh
curl http://127.0.0.1:8787/v1/chat/completions \
  -H "Authorization: Bearer $GATEWAY_KEY" \
  -H "Content-Type: application/json" \
  -d '{"model": "chat-default", "stream": true,
       "messages": [{"role": "user", "content": "Pesanan saya belum sampai, HP 0812-0000-1234"}]}'
```

The phone number leaves the gateway as `[PHONE_1]` and comes back restored in the answer when the key is in tokenise mode. Response headers report what happened: `x-gateway-provider`, `x-gateway-model`, `x-gateway-attempts`, `x-gateway-cache`, `x-gateway-pii`, `x-gateway-cost-micro-idr`, `x-gateway-budget-remaining-idr` and the `x-ratelimit-*` pair. A request can opt out of the cache with `x-gateway-cache-control: no-store`, out of failover with `x-gateway-fallback: off`, and shorten its deadline with `x-gateway-timeout-ms`. Every endpoint is listed in [docs/api.md](docs/api.md).

## Gating a release with evals

```sh
npm run evals:gate
```

runs the ticket-triage suite (32 synthetic Indonesian support tickets) against the prompt behind `staging` and the one behind `production`, through an in-process gateway on the simulator. Output on this machine, seed 42, 2,000 resamples:

```text
Eval gate: ticket-triage (32 cases, 1 sample per case)
  baseline   ticket-triage v3 on chat-default  mean 0.422
  candidate  ticket-triage v4 on chat-default  mean 0.922
  difference +0.500 (95% CI +0.344 to +0.672, 2000 resamples, seed 42)
  per case: 17 better, 0 worse, 15 unchanged
  json_schema: 0.469 to 1.000 (+0.531)
  exact (category): 0.375 to 0.844 (+0.469)
  exact (priority): 0.469 to 1.000 (+0.531)
  verdict PASS: the candidate is not worse than the baseline by more than 0.02
```

Swapping the model to the cheaper alias (`--baseline ticket-triage@v4 --candidate ticket-triage@v4 --candidate-model chat-economy`) gives a mean difference of -0.078 with a 95% CI of -0.172 to +0.016, so the gate fails with exit code 1: the data cannot show the cheaper model stays within the margin. These scores measure simulated providers on a synthetic dataset; they say the harness works, not how any real model performs.

Against a running gateway, pass `--gateway http://127.0.0.1:8787` with `GATEWAY_API_KEY` set, and add `--publish` with `ADMIN_TOKEN` to show the run in the console. `npm run evals` without arguments prints the usage.

## Quality checks

| Command | What it runs |
|---|---|
| `npm run lint` | Biome, then `scripts/check-repo-rules.mjs` (no em or en dashes, 200-line TypeScript files, arrow functions only, Markdown list style) |
| `npm run typecheck` | `tsc` for the server workspaces, the console and the e2e project |
| `npm test` | Vitest with two workers: gateway, evals, contracts and console tests |
| `npm run build` | Production build of the console, the gateway bundle and the eval CLI |
| `npm run ci` | All of the above plus the eval gate |
| `npm run test:e2e` | Playwright smoke tests against a freshly seeded build (uses the installed Google Chrome; set `PLAYWRIGHT_CHANNEL=bundled` to use a Playwright browser) |
| `npm run screenshots` | Recaptures `docs/screenshots/` at 1440 by 900 |

## Configuration

Environment variables are documented in [.env.example](.env.example). Providers, aliases, prices, breaker thresholds, retries, cache and deadlines live in [gateway/config/gateway.json](gateway/config/gateway.json). Prices there are illustrative Rupiah figures per million tokens for the simulated models, not quotes from any vendor. `UPSTREAM_MODE=live` sends traffic to the configured base URLs with the provider keys from the environment; the adapters for that path are covered by protocol tests against the simulator, not by calls to real vendors.

## Documentation

- [docs/architecture.md](docs/architecture.md): the request pipeline, routing and failover, budgets, the PII guard, observability and the evaluation statistics
- [docs/api.md](docs/api.md): public and admin endpoints with their error codes
- [docs/design-system.md](docs/design-system.md): the operator console design system and its tokens
- [docs/status.md](docs/status.md): what works, what is simulated and what is missing
- [AGENTS.md](AGENTS.md): conventions for anyone, human or agent, changing the code

## Screenshots

| | |
|---|---|
| ![Request trace and redaction](docs/screenshots/02-request-trace-redaction.png) | ![Keys and budgets](docs/screenshots/03-keys-budgets.png) |
| ![Evaluation gate](docs/screenshots/04-eval-gate-comparison.png) | ![Routing in dark theme](docs/screenshots/05-routing-test-request-dark.png) |
