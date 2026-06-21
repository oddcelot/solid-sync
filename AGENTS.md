# AGENTS.md — solid-sync

## Stack

This project is built on **SolidJS 2.0 (beta)**. It is **NOT Solid 1.x and NOT React** — both are
dominant sources of subtly-wrong code here. Do not pattern-match APIs from memory; verify against the
vendored docs below before writing or reviewing Solid code.

## Solid 2.0 skill

A project skill encodes the 1.x→2.0 footguns and points into the source docs:

- `.claude/skills/solid-2/SKILL.md` — invoke `/solid-2`, or it loads automatically when working on
  Solid components, signals, stores, effects, control flow, async data, context, refs, or JSX.

## Reference docs (vendored submodule)

The Solid repo `next` branch is vendored as a git submodule at `vendor/solid` so the 2.0 docs ship
in-repo and stay version-locked.

- **Cheatsheet (start here):** `vendor/solid/packages/solid/CHEATSHEET.md`
- **Migration guide (1.x → 2.0, before/after):** `vendor/solid/documentation/solid-2.0/MIGRATION.md`
- **RFC deep-dives:** `vendor/solid/documentation/solid-2.0/`
  - `01-reactivity-batching-effects.md` — split effects, microtask batching, `flush`, `onSettled`
  - `02-signals-derived-ownership.md` — derived primitives, ownership, context-as-provider
  - `03-control-flow.md` — `For`/`Repeat`/`Show`/`Switch`/`Loading`/`Errored`/`Reveal`/`dynamic`
  - `04-stores.md` — draft-first setters, `merge`/`omit`, projections, `reconcile`, `snapshot`
  - `05-async-data.md` — async computations, `Loading`, `isPending`, `latest`, `refresh`
  - `06-actions-optimistic.md` — `action`, `createOptimistic`/`createOptimisticStore`
  - `07-dom.md` — attributes, `class`, refs/directives, events
  - `08-dev-diagnostics.md` — dev-mode warning/error codes
  - `09-typescript-jsx.md` — `jsxImportSource`, renderer-owned JSX types

Upstream: https://github.com/solidjs/solid/tree/next/documentation/solid-2.0

### Working with the submodule

```sh
git submodule update --init --recursive   # after a fresh clone
git submodule update --remote vendor/solid # pull newer 2.0 docs (tracks the `next` branch)
```

## Top footguns (full list in the skill)

- Imports moved: `solid-js/web` → `@solidjs/web`; `solid-js/store` → `solid-js`. tsconfig
  `"jsxImportSource": "@solidjs/web"`.
- Props are values, not accessors: `<X v={count()} />`; read `props.v` (never destructure props).
- `createEffect(compute, apply)` — split, two-arg only. `onMount` → `onSettled`.
- Writes are microtask-batched; reads reflect after `flush()`. No writes/reads in owned scope.
- Stores are draft-first (`produce` is the default). `unwrap`→`snapshot`, `mergeProps`→`merge`, `splitProps`→`omit`.
- Async lives in computations (no `createResource`); wrap in `<Loading>`; `Suspense`→`Loading`,
  `ErrorBoundary`→`Errored`, `SuspenseList`→`Reveal`, `Index`→`<For keyed={false}>`.
- `use:` directives → `ref` factories; `classList` → `class` object/array; `Context.Provider` → `<Context value={…}>`.

## App architecture — Turso sync showcase

"Sync Lab" is a local-first task board on a browser-embedded Turso replica
(`@tursodatabase/sync-wasm`). Conventions for working in it:

- **Data access goes through Drizzle, not raw SQL.** `src/db/schema.ts` is the source of truth;
  query/mutate via the `db` builder in `src/db/orm.ts`.
- **`orm.ts` bridges Drizzle → the WASM engine via `sqlite-proxy`, routing through the sync
  engine's own `prepare`** (not a raw inner connection) so local writes stay journaled as CDC and
  get pushed to the remote. Don't bypass it, or sync silently stops tracking writes.
- **The schema lives in two places that must stay in step:** `schema.ts` and the hand-written
  boot DDL in `src/db/client.ts`. `drizzle-kit` can only `generate` SQL (`pnpm db:generate`) — it
  cannot migrate the in-browser engine — so apply any column change to the boot `db.exec` too.
- **State is module-scoped and detached** via `runWithOwner(null)` + `createRoot`
  (`src/lib/reactive-root.ts`): `state/sync.ts` (sync controller) and `state/todos.ts` (optimistic
  store). Imperative guard reads inside the sync loop are wrapped in `untrack`.

### Styling — UnoCSS, no stylesheet

Styling is atomic UnoCSS (`@unocss/preset-mini`), configured in `uno.config.ts` and wired via
`unocss/vite` in `vite.config.ts`; `main.tsx` imports `virtual:uno.css`. There is **no `index.css`** —
don't add one. Conventions:

- **Layout is inline utility classes** in the JSX; the few repeated multi-prop pieces
  (`btn`/`btn-primary`/`btn-ghost`/`btn-danger`, `card`, `field`, `badge`, `stat`) are `shortcuts`
  in `uno.config.ts`. Dark-palette tokens (`bg`, `panel`/`panel-2`, `default` border, `muted`,
  `accent`, `info`, `warn`, `danger`) live in `theme.colors` — use `bg-panel`, `text-muted`, etc.
- **Global base styles** (font, `color-scheme`, body bg, box-sizing, form `font: inherit`) are in the
  `preflights` block of `uno.config.ts`, not a CSS file.
- **Icons** are `@unocss/preset-icons` over the Phosphor collection (`@iconify-json/ph`): use
  `i-ph-<name>` (e.g. `i-ph-trash`, `i-ph-arrows-clockwise`). Monochrome glyphs inherit `currentColor`,
  so `text-*` tints them. Adding a new icon name just works as long as it exists in the `ph` set.

### Don't break the WASM boot

Both are load-bearing — undoing either stops the database from starting:

- **Cross-origin isolation** — `vite.config.ts` sends COOP/COEP for `dev` *and* `preview`. The
  wasm32-threads build needs SharedArrayBuffer; any deploy host must send the same headers.
- **emnapi pin** — `pnpm-workspace.yaml` pins `@emnapi/*` to the 1.8.x line. A newer emnapi
  crashes the worker-threadpool init (`whenLoaded` undefined). Keep the override across dep bumps.

### Secrets

Remote creds load from `.env.local` (`VITE_TURSO_*`, gitignored) with an in-app override. `VITE_`
vars are inlined into the client bundle, so the token is a **public operational credential**
(browser-direct DB, no backend) — use a least-privilege, rotatable token. For production, mint
short-lived tokens via the `authToken: async () => …` hook in `src/db/client.ts`.
