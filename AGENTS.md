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
