# API

All bodies are JSON. Every response carries `x-request-id`, and every error uses one envelope:

```json
{ "error": { "code": "budget_exceeded", "message": "...", "details": { }, "request_id": "req_..." } }
```

## Public endpoints

| Method and path | Auth | Purpose |
|---|---|---|
| `POST /v1/chat/completions` | API key | OpenAI-compatible chat completion, `stream: true` for server-sent events |
| `GET /v1/models` | API key | The aliases this key may call, in the OpenAI list format |
| `GET /v1/prompts/:name?label=` or `?version=` | API key | The prompt version behind a label or number, for clients that render prompts themselves |
| `GET /health` | none | `status`, `version`, `upstreamMode` and the state of the database and each breaker |
| `GET /metrics` | none | Prometheus text format |

### Chat completion extensions

| Input | Effect |
|---|---|
| `prompt: { name, label or version, variables }` | Renders a registered prompt instead of, or before, `messages` |
| `x-gateway-cache-control: no-store` | Skips the cache for this request |
| `x-gateway-fallback: off` | Uses only the first target of the alias chain |
| `x-gateway-timeout-ms` | Shortens the request deadline, capped by the configured maximum |
| `traceparent` | Continues an existing W3C trace |

Response headers: `x-gateway-provider`, `x-gateway-model`, `x-gateway-attempts`, `x-gateway-cache` (`hit`, `miss` or `bypass`), `x-gateway-pii` (findings count), `x-gateway-cost-micro-idr`, `x-gateway-budget-remaining-idr`, `x-ratelimit-limit-requests`, `x-ratelimit-remaining-requests`, `x-ratelimit-limit-tokens` and `x-ratelimit-remaining-tokens`.

Not supported, and refused with `422 unsupported_parameter` rather than ignored: `tools`, `tool_choice`, `functions`, `function_call`, `audio` and `modalities`. `n` must be 1.

## Admin endpoints

Admin calls use `Authorization: Bearer $ADMIN_TOKEN`.

| Method and path | Purpose |
|---|---|
| `GET /admin/overview?window=24h` or `7d` | KPIs, traffic and latency buckets, spend by team, models in use |
| `GET /admin/requests` | Request log, filters `status`, `keyId`, `pii=any`, `q`, cursor pagination with `cursor` and `limit` (up to 200) |
| `GET /admin/requests/:id` | One request with guarded prompt and answer previews and its spans |
| `GET /admin/keys`, `POST /admin/keys` | List keys, create one (the secret is returned once) |
| `PATCH /admin/keys/:id`, `POST /admin/keys/:id/revoke` | Change limits, aliases, budget or guard mode; revoke |
| `GET /admin/routing` | Providers with breaker state and recent health, aliases with chains and prices |
| `POST /admin/playground` | A test request through the full pipeline under a dedicated `console-playground` key |
| `POST /admin/pii/preview` | Runs the PII guard on text in a given mode; nothing is stored |
| `GET /admin/prompts`, `POST /admin/prompts/:name/versions`, `POST /admin/prompts/:name/labels` | Prompt registry |
| `GET /admin/evals/runs`, `GET /admin/evals/runs/:id`, `POST /admin/evals/runs` | Evaluation reports, published by the CLI with `--publish` |

## Error codes

| Code | HTTP | When |
|---|---|---|
| `validation_error` | 422 | The body does not match the contract |
| `unsupported_parameter` | 422 | A known OpenAI field the gateway does not implement |
| `invalid_api_key` | 401 | Missing or unknown key |
| `key_revoked` | 403 | The key was revoked |
| `model_not_allowed` | 403 | The alias is not in the key's allowed list |
| `unknown_model` | 404 | No such alias |
| `request_too_large` | 413 | The body exceeds the size limit |
| `rate_limited` | 429 | Request or token bucket empty, with `Retry-After` |
| `budget_exceeded` | 402 | The worst-case reservation does not fit the remaining monthly budget |
| `pii_blocked` | 422 | The key is in block mode and personal data was found |
| `upstream_rejected` | 400 | A provider rejected the request as invalid |
| `providers_unavailable` | 503 | Every target failed or had an open circuit |
| `deadline_exceeded` | 504 | The request deadline passed |
| `stream_interrupted` | 502 | Sent in-band when a stream fails after its first token |
| `prompt_not_found` | 404 | Unknown prompt, label or version |
| `prompt_variable_missing` | 422 | A template variable was not supplied |
| `model_not_priced` | 500 | A configured model has no price, so the gateway refuses to serve it |
| `unauthorized` | 401 | Missing or wrong admin token |
| `not_found` | 404 | Unknown admin resource |
| `internal_error` | 500 | A bug; the log line with the same `request_id` has the cause |
