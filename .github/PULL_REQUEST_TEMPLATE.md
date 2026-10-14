## Type

<!-- one: new feat | refactor | fix | chore -->

- [ ] New feature / Refactor / Bug fix / Chore

## Summary

<!-- One short paragraph: what this PR does and why. -->

## Changelog

<!-- Human-readable, one verb-leading bullet per line. No implementation detail. -->

- Added ...
- Fixed ...

## Migration / Env

<!-- Schema, env vars, gateway.json or infra changes. Write "None" if not applicable. -->

- [ ] SQLite migration (forward only, appended to `gateway/src/platform/migrations.ts`)
- [ ] New or renamed env vars (documented in `.env.example`)
- [ ] Change to `gateway/config/gateway.json` (providers, aliases, prices, limits)
- [ ] None

Notes: ...

## Breaking Changes / Feature Impact

<!-- Behavior that changes for API callers, the console or the eval CLI. Write "None" if not applicable. -->

- None

## Version

<!-- Every PR bumps the root package.json version: patch for fix/chore/docs, minor for feature/refactor, major for breaking. GET /health serves it. -->

- [ ] Root `package.json` version bumped: `0.0.0` -> `0.0.0`

## Verification

- [ ] `npm run typecheck` passes
- [ ] `npm run lint` passes
- [ ] `npm test` passes
- [ ] `npm run build` passes
- [ ] `npm run evals:gate` passes, or the failure is the point of this PR
- [ ] `npm run test:e2e` passes when the console or an HTTP route changed

## Follow-up

<!-- Anything intentionally out of scope. Write "None" if not applicable. -->
