# Model Gateway and Evals

An OpenAI-compatible model gateway (routing with failover, Rupiah budgets, an Indonesian PII guard, caching, metering and traces) plus an evaluation harness that gates prompt and model releases, and an operator console over both. npm workspaces, Node 24, TypeScript, Hono, SQLite through `node:sqlite`, React 19 with Vite and Tailwind CSS v4. This is a Weaveward prototype: every provider, key, team and identifier in it is synthetic.

## Read this before you write

| Before | Read |
|---|---|
| Any `.ts` / `.tsx`, including a one-line change | `.claude/skills/ts-conventions/SKILL.md`, the full ruleset, non-negotiable |
| Anything touching request flow, routing or budgets | `docs/architecture.md`, which walks one request end to end and names the invariants |
| Anything visual in `console/` | `docs/design-system.md`; every colour, radius and font comes from `console/src/styles/tokens.css` |
| Running, seeding or demoing | `README.md` |
| What works and what does not | `docs/status.md` |

## Layout

| Path | Holds |
|---|---|
| `contracts/` | Wire contracts shared by every workspace: zod schemas, domain keys (`*_KIND`, `*_STATUS`), API paths, span names, money and time helpers |
| `gateway/` | The Hono server: `chat/` (request pipeline), `routing/` (fallback chains, breakers, retries, deadlines), `providers/` (OpenAI, Anthropic, Gemini and Ollama adapters plus a scripted fake), `simulator/` (vendor wire protocols for offline runs), `pii/`, `policy/` (rate limits, budgets, pricing), `cache/`, `metering/`, `observability/`, `prompts/`, `http/` (routes and error mapping), `platform/` (clock, logger, ids, errors, SQLite) and `bootstrap/` (composition root) |
| `evals/` | The evaluation library and CLI: datasets, graders, paired bootstrap statistics, gate decision, gateway target |
| `demo/` | The seed that drives seven days of synthetic traffic through a real gateway on a virtual clock |
| `console/` | The operator console: `features/<page>/` with a `use-*-page.ts` hook per page, `components/` shared UI and charts, `messages/` for every user-facing sentence |
| `e2e/` | Playwright smoke tests and the screenshot run against a freshly seeded build |
| `scripts/` | Repository rules check and `.env` generator |

## Ground rules

- External providers are reached only through `providers/` adapters, and tests never touch the network: the protocol simulator and the scripted fake provider stand in for vendors
- Time comes from the injected `TClock`; only `platform/clock.ts` reads the wall clock, which is what lets the seed and the tests run days of traffic in seconds
- Money is integer micro-Rupiah (`MICRO_PER_RUPIAH`) from estimate to settlement. A model without a price is refused, never served for free
- Personal data is guarded before anything leaves the process, and the request log stores only the guarded text
- Errors are typed (`EGatewayError` with an `ERROR_CODE`) and mapped to the `{"error": {"code", "message", "details", "request_id"}}` envelope once, in `http/error-handler.ts`
- Logs are one JSON object per line with `service`, `version` and `request_id`, through `platform/logger.ts`. `console.log` is banned in application code by Biome; secrets and message bodies are redacted by `platform/redact.ts`
- User-facing copy lives in `messages/<feature>/message.ts` as one `SCREAMING_SNAKE` object `as const`, in the console, the evals CLI and the simulator phrases alike

## Content must be honest

No real company is presented as a customer, and no metric, benchmark or deployment is invented. Numbers in documentation come from a command someone can rerun, with the conditions written next to them. Simulated providers keep `-sim` names and `.invalid` hosts so a screenshot cannot be mistaken for a production integration.

## No em dashes

The em dash (U+2014) and the en dash (U+2013) are not used anywhere in this repository: not in documentation, code, user-facing copy, test fixtures, commit messages or pull request text. Rewrite the sentence so ordinary punctuation carries the relationship: a comma, a colon, a semicolon, parentheses, or a full stop and a new sentence. `scripts/check-repo-rules.mjs` fails the lint step when either character appears.

## List items do not end with a full stop

A bullet or a numbered item carries no closing punctuation, even when it is a full sentence. An item made of several sentences keeps the full stops between them and drops only the last one. Paragraphs, table cells and headings are unaffected, and a question mark or an exclamation mark at the end of an item stays. The rules script checks Markdown files for this too.

## Every change bumps the version

Bump `version` in the root `package.json` in the same commit as the change: patch for a fix, chore or docs change, minor for a feature or a behavior-changing refactor, major for a breaking change. `gateway/src/platform/version.ts` reads it, `GET /health` serves it, every log line carries it, and the console shows it in the sidebar, so a running build can name itself.

## PRs and reviews

Fill `.github/PULL_REQUEST_TEMPLATE.md` section by section, writing "None" rather than deleting a section. Reviews follow `.github/PULL_REQUEST_REVIEW_TEMPLATE.md` and always cover Functional, Clean Code and Feature Suggestions, with a P0-P3 severity on findings in the first two. Branch off `main`, keep the branch short-lived, and squash-merge once CI is green.

**Commits and PRs carry no AI attribution.** Never add a co-author trailer for an AI tool, a session line, a "Generated with" footer, or any similar marker to a commit message or pull request description.

**Commits are authored by the account that owns the work.** Set `user.name` and `user.email` to the owner's own account before committing.

## Commands

Every command is reachable through `make`, and `make help` lists every target. Each target delegates to the npm script of the same purpose, so on a machine without `make` the npm script is the equivalent (`make ci` is `npm run ci`). `npm run ci` runs lint, typecheck, the unit and integration tests, the production build and the evaluation gate; run it before pushing. The Playwright run (`npm run test:e2e`) needs Google Chrome or `PLAYWRIGHT_CHANNEL=bundled` with a matching Playwright browser.

## Where these rules live

This file is the single source of truth for agent instructions and is vendor-neutral. `CLAUDE.md` is a one-line stub that imports it (`@AGENTS.md`). Edit this file, never the stub.
