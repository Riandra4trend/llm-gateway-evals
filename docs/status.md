# Status

Version 0.1.0, a working prototype. It runs end to end on one machine against simulated providers with synthetic data. It has not been deployed, load tested or connected to a real provider account.

## Verified on this machine

Windows 11, Node.js 24.19.0, measured on 14 October 2026:

| Check | Result |
|---|---|
| `npm test` | 27 test files, 183 tests passing (gateway, evals and contracts 158, console 25), about 17 s with two workers |
| `npm run test:e2e` | 10 Playwright smoke tests passing against a freshly seeded build in Google Chrome, about one minute including the seed |
| `npm run lint` | Biome clean, repository rules clean |
| `npm run typecheck` | Clean for the server workspaces, the console and the e2e project |
| `npm run build` | Console, gateway bundle and eval CLI build; the console's entry chunk is about 240 kB (75 kB gzip) with one lazy chunk per page |
| `npm run evals:gate` | PASS for ticket-triage v4 against v3, mean difference +0.500, 95% CI +0.344 to +0.672 (32 cases, seed 42) |
| `docker compose config` | The compose file is valid; the image itself has not been built or run here |
| `npm run seed` | 3,903 requests over seven days and the current morning, 10 keys, 4 evaluation runs, about 45 s |

The test suite covers, among others: streaming in all four wire formats, failover with an injected failing provider, breaker opening and half-open probing, retries honouring `Retry-After`, deadlines and stalled streams, no failover after the first token, rate limits and token refunds, budget reservation and settlement, fail-closed pricing, every PII detector including NIK date and province rules, placeholder restoration across stream chunks, cache scoping and TTL, metrics output, prompt labels, every grader, the bootstrap and the gate, and the CLI exit codes.

## Simulated, not real

- Providers are the built-in protocol simulator (`*-sim` on `.invalid` hosts). The adapters speak the real wire formats, but no request has gone to OpenAI, Anthropic, Google or an Ollama server
- Model names (`sim-fast`, `sim-pro`) and Rupiah prices are illustrative and do not describe any vendor's models or price list
- Every key, team, customer message, NIK, NPWP, phone number, email, card and account number is generated. Test card numbers are the well-known test numbers; NIK values are generated to pass the structural rules
- Evaluation scores measure the simulator's deterministic answers. They show that the harness and the gate work, not how a real model performs

## Known limits

- Rate-limit buckets, breaker windows and the cache live in process memory, so they reset on restart and are not shared between instances. The rate limiter's interface is asynchronous so a shared store such as Redis can replace it, but that adapter is not written
- The cache is exact-match only; there is no semantic cache
- The PII guard does not detect names or street addresses, and redaction is pattern based, so formats it does not know pass through
- Token usage falls back to an estimate (UTF-8 bytes divided by three, plus a small overhead per message) when a provider omits usage; such rows are flagged as estimated
- Only text chat completions are supported: tools, function calling and audio are refused with `unsupported_parameter`, image content parts fail validation, and there is no embeddings endpoint
- The console has one admin role behind one shared token; there are no user accounts, per-team views or audit log of admin actions
- SQLite suits one instance. Retention, archiving and a multi-instance store are not implemented
- The console copy is English. The demo data, prompts and simulator answers are Bahasa Indonesia

## Next steps

1. Point one alias at a real provider in `live` mode behind a feature flag and compare simulator and live traces
2. Move buckets, breaker state and cache to a shared store for more than one instance
3. Add retention and an export of the request log
4. Add per-team console access and an audit trail of key and label changes
5. Run the gate in CI on every prompt change with `--publish`
