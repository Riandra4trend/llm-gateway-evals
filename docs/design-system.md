# Design system: Operator console

The console is a working tool for the people who run the gateway: platform engineers watching providers fail over, team leads checking budgets, and whoever approves a prompt release. It is dense, quiet and exact. Colour is reserved for state and for the one action that calls a model; everything else is graphite on slate.

Every value below exists in code. The tokens are CSS custom properties in [`console/src/styles/tokens.css`](../console/src/styles/tokens.css), mapped to Tailwind colour names by the `@theme inline` block in [`console/src/styles/index.css`](../console/src/styles/index.css). Components use the semantic names (`bg-panel`, `text-ink-2`, `bg-accent`), never raw hex.

## Palette

| Token | Light | Dark | Role |
|---|---|---|---|
| `--lge-graphite` | `#111827` | `#111827` | Text and primary actions in light mode, the page background in dark mode |
| `--lge-slate` | `#f8fafc` | `#f8fafc` | The page background in light mode, text in dark mode |
| `--lge-violet` (`accent`) | `#6d28d9` | `#6d28d9` | AI actions only: the "Send test request" button and its links |
| `--lge-pass` | `#16a34a` | `#16a34a` | Healthy breakers, passed gates and grades |
| `--lge-fail` | `#dc2626` | `#dc2626` | Failed requests, open circuits, failed gates |
| `--lge-warn` | `#d97706` | `#d97706` | Refused by policy, half-open circuits, budgets above 80%, the gate margin line |

Each status colour has a `-soft` background and a `-text` foreground per theme (for example `--lge-pass-text` is `#15803d` in light and `#86efac` in dark), because a mark colour that works for a bar fails WCAG contrast as text. Status is never colour alone: badges carry an icon and a label, and grade chips carry a check or a cross.

Surfaces: `--lge-panel`, `--lge-panel-muted` and `--lge-panel-raised` for cards, table headers and overlays; `--lge-border` and `--lge-border-strong` for hairlines and inputs; `--lge-mask` with `--lge-on-mask` for PII placeholders such as `[PHONE_1]`.

## Data colours

| Token | Light | Dark | Use |
|---|---|---|---|
| `--lge-data-1` | `#2a78d6` | `#3987e5` | The primary series: served requests, p95 latency, budget meters, confidence intervals |
| `--lge-data-context` | `#64748b` | `#94a3b8` | Context series such as p50 latency |
| `--lge-data-fail` | `#dc2626` | `#ef4444` | Failed requests and failed provider attempts |
| `--lge-data-warn` | `#d97706` | `#d97706` | Requests refused by policy |
| `--lge-grid`, `--lge-axis` | `#e2e8f0`, `#cbd5e1` | `#2c3a4e`, `#475569` | Recessive grid and axes |

The traffic stack is ordered failed, served, refused, so the two warm colours never touch. That three-colour set was checked with a palette validator for both themes (light against `#fcfcfb`, dark against `#1f2937`): all lightness, chroma, colour-blind separation, normal-vision separation and 3:1 contrast checks pass, with the closest colour-blind pair at a ΔE of 26.4 in light and 24.0 in dark. Latency uses the emphasis pattern instead of a categorical set: p95 in data blue against p50 in a neutral grey, both labelled at the end of the line, so identity never depends on hue.

Chart marks follow one set of rules: 2 px lines, 4 px rounded data ends anchored to the baseline, a 2 px surface gap between stacked segments, integer-friendly axis steps (1, 2 or 5 times a power of ten), a legend for every multi-series chart, a hover tooltip, and a screen-reader table next to every SVG.

## Typography

- **Inter** (400, 500, 600 via `@fontsource/inter`) for the interface. Body copy is 13 px, table headers 11 px uppercase with tracking, KPI values 22 px semibold, page titles 20 px
- **JetBrains Mono** (400, 500 via `@fontsource/jetbrains-mono`) for anything a user might copy or compare: request ids, key names and prefixes, model and alias names, prompts, answers, placeholders and trace span names
- Numbers in tables and KPIs use tabular figures (`.tabular`) so columns line up

## Shape and depth

Radii are `--lge-radius-sm` 4 px (badges, chips), `--lge-radius-md` 6 px (inputs, buttons) and `--lge-radius-lg` 10 px (panels, dialogs). Panels sit on a 1 px border with a barely visible shadow (`--lge-shadow-panel`); only dialogs and the request drawer float (`--lge-shadow-pop`) over a dimmed `--lge-overlay`.

## Components

All in `console/src/components/`:

- **ui**: `Button` (primary graphite, accent violet, secondary, ghost, danger), `Badge` with a tone and icon, `Panel` and `PageHeader`, `Table` with sticky headers and keyboard row cursor, `Field`, `TextInput`, `TextArea`, `Select`, `Checkbox`, `Segmented` (native radio inputs), `Dialog`, `Meter` with warn and full thresholds, `KpiTile`, `Mono` and `CopyButton`, `MaskedText` for guarded text, `EmptyState`, `ErrorState` (shows the request id to quote) and `Skeleton`
- **charts**: `StackedColumns`, `LineChart`, `BulletBars` (spend against budget), `IntervalChart` (confidence intervals with zero and margin lines), `MiniInterval` (a row-sized interval) and `TraceWaterfall`
- **shell**: sidebar navigation in two groups (Operate, Quality), top bar with gateway health and the simulated-upstream badge, keyboard shortcuts dialog

## States

Every page derives one of four states from its query with `viewState`: loading (skeleton rows), error (message, reference id and retry), empty (what to do next) and ready. A refetch keeps the previous data on screen at reduced opacity instead of flashing a skeleton.

## Themes, layout and input

- Light and dark themes come from the same semantic tokens; the choice follows the system preference until the user toggles it (`t`), and it is stored per browser
- The layout works from 390 px to 1440 px and wider: the sidebar becomes a drawer below 1024 px, KPI grids reflow, wide tables scroll inside their panel and drop secondary columns, and the interval chart switches to stacked labels on narrow screens
- Keyboard: `g` then `o`, `r`, `k`, `p`, `e`, `m` or `d` to move between pages, `/` to search requests, `j` and `k` to move through table rows, `Enter` to open, `Esc` to close, `?` for the list
- Focus is always visible, dialogs take focus when they open, and the reduced-motion preference turns transitions off

## Principles

1. **State before decoration**: colour means pass, fail, warn or AI action; anything else is neutral
2. **Copyable means monospace**: ids, names and payloads are set in JetBrains Mono and can be copied
3. **Show the evidence**: every verdict (a gate, a breaker, a blocked request) sits next to the numbers that produced it
4. **Never show what the provider did not see**: the request log renders guarded text, with placeholders highlighted, never the original personal data
