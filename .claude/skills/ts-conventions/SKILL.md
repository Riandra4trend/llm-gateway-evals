---
name: ts-conventions
description: Apply this project's TypeScript conventions. Load this BEFORE writing or editing any .ts/.tsx file in this repo, including a one-line change, and re-check it before calling the work done. Covers the React component signature (`const X: FC<TProps> = (props): ReactElement =>`, props read as `props.x`), arrow functions only, no plain strings (copy in `messages/<feature>/message.ts`, domain keys in `contracts` const objects), the 200-line file limit, logic and UI separation, T/I/E prefixes, ts-pattern for conditionals, ts-belt for arrays and objects, explicit return types, typed errors mapped once, and no em or en dashes anywhere.
---

# TypeScript conventions

Non-negotiable rules for every `.ts`/`.tsx` file written or edited in this repository. They are the engineering standard shared across Weaveward projects, adapted where this repository differs: there is no Effect layer, because the gateway is a single Hono service whose composition root (`gateway/src/bootstrap/`) wires plain factory functions, and its typed errors are `EGatewayError` values mapped once at the HTTP edge.

Read the whole file before writing code and again before calling the work done. The rule most often missed on the second pass is **no plain strings**.

## React component signature

```tsx
export const KeysTable: FC<TKeysTableProps> = (props): ReactElement => (
	<Table label={KEYS_MESSAGE.TITLE}>...</Table>
);
```

1. The const carries `FC`, or `FC<TProps>` when the component takes props
2. The return type `ReactElement` is written out, even though `FC` implies it
3. Props are never destructured in the parameter list: the parameter is `props` and values are read as `props.keys`. A component that forwards the rest of its props destructures on the first line of the body and names the rest `rest`

## Arrow functions only

Every function is an arrow function assigned to a `const`. The `function` keyword is not used, except for generators, which an arrow function cannot express. `scripts/check-repo-rules.mjs` enforces this.

## No plain strings

Every string that carries meaning is named by a shared constant.

**User-facing copy** (labels, status text, error messages, empty states, button text, CLI output, simulator phrases) lives in `src/messages/<feature>/message.ts` of the package that shows it, as one `SCREAMING_SNAKE` object declared `as const`. Components and hooks import the constant; they never contain the sentence. Templates use `{name}` placeholders filled by `fill` (console) or `fillMessage` (evals).

**Domain keys and enum-like values** (statuses, error codes, header names, API paths, span attribute names, provider kinds, grader kinds) live in a const object in `contracts/src/keys/`, with the union type derived from it:

```ts
export const BREAKER_STATE = { CLOSED: "closed", OPEN: "open", HALF_OPEN: "half_open" } as const;
export type TBreakerState = (typeof BREAKER_STATE)[keyof typeof BREAKER_STATE];
```

Reference the constant at every call site: `z.enum(BREAKER_STATE)`, `match(state).with(BREAKER_STATE.OPEN, ...)`, `{ state: BREAKER_STATE.CLOSED }`. A stale `.with("open", ...)` arm still compiles after a rename and silently never matches.

**Exempt:** Tailwind class strings, HTML attribute values such as `type="submit"`, SQL text inside repositories, and test fixtures that describe input data.

## File size

200 lines at most per file. Split by responsibility (one route group, one adapter, one chart, one page hook), not by chopping a file in half. `scripts/check-repo-rules.mjs` enforces the limit.

## Separate logic from UI

Components render. Nothing else.

- Data fetching, mutations, derived state and URL state live in hooks (`console/src/hooks/`, `features/<page>/use-<page>-page.ts`) or in pure modules (`console/src/lib/`)
- A page component calls its page hook once and renders the result through `viewState`, which yields loading, error, empty and ready states

## No comments

Code reads clearly enough that a comment adds nothing. Rename, extract or restructure instead of explaining. The exceptions are tool directives such as a `biome-ignore` with its reason, and the header of a standalone script, which documents how to run it.

## No em dashes

The rule and the rewrites that replace it are in `AGENTS.md`, and they cover source files too. An empty value is shown as a plain hyphen (`COMMON_MESSAGE.NOT_SET`).

## Naming prefixes

- `T` for anything declared with `type`: `TApiKey`, `TRouteRequest`, `TClock`
- `I` only for a literal `interface`, which this repository does not need
- `E` for enums and error classes: `EGatewayError`, `EApiError`, `EEvalInput`

## No inline object types on inputs

A parameter is never typed with an object literal. Wire inputs come from the zod schemas in `contracts` (`TKeyCreateInput`, `TChatCompletionRequest`, `TPiiPreviewInput`), and a function takes exactly that inferred type. Component props and hook results get a named `T...Props` or `T...` type.

## ts-pattern for conditionals

Replace `if`/`else` chains, `switch` and nested ternaries with `match(...).with(...).exhaustive()`. Use `.otherwise()` only when a fallback is intentional. A plain ternary for a single true or false branch is fine. A guard clause that returns early, or one that throws a typed error, may stay a plain `if`.

## ts-belt for arrays and objects

Use `A` and `D` from `@mobily/ts-belt` instead of `Array.prototype` and `Object.*` methods. Two traps found in this codebase:

- `A.filterMap` keeps `null`; use `mapPresent` from `contracts` to map and drop missing values
- `A.range` and `A.rangeBy` overflow on numbers beyond 32 bits, so build millisecond sequences with `A.makeWithIndex`

## Errors

Throw `gatewayError(ERROR_CODE.X, details)` inside the gateway; `http/error-handler.ts` maps it once to the `{"error": {"code", "message", "details", "request_id"}}` envelope and the HTTP status in `ERROR_STATUS`. Never build an error response by hand in a route.

## Explicit return types

Every function, arrow function and method declares its return type, including one-liners and React components.
