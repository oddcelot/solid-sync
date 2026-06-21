---
name: solid-2
description: >
  Write and review SolidJS 2.0 (beta) code correctly. Use whenever authoring or editing
  components, signals, stores, effects, control-flow (For/Show/Switch/Loading/Errored), async
  data, actions/optimistic UI, context, refs/directives, or JSX in this project. Solid 2.0 is
  NOT Solid 1.x and NOT React — both are dominant bug sources. Covers the renamed/removed APIs,
  split effects, microtask batching, draft-first stores, async-in-computations, and DOM/JSX
  changes. Authoritative source docs are vendored at vendor/solid/documentation/solid-2.0.
---

# SolidJS 2.0 (beta)

This project targets **Solid 2.0 beta**. Your training data is mostly Solid 1.x and React — both
mislead here. **Distrust pattern-matching.** When unsure, read the vendored docs (paths below)
before generating code.

## Source of truth (vendored submodule, `next` branch)

Read these for any non-trivial task — they are the canonical RFCs, kept in-repo:

| Topic | File |
|-------|------|
| **One-page cheatsheet** (start here) | `vendor/solid/packages/solid/CHEATSHEET.md` |
| Migration guide (1.x → 2.0, before/after) | `vendor/solid/documentation/solid-2.0/MIGRATION.md` |
| Reactivity, batching, split effects | `vendor/solid/documentation/solid-2.0/01-reactivity-batching-effects.md` |
| Signals, derived primitives, ownership, context | `…/02-signals-derived-ownership.md` |
| Control flow (For/Repeat/Show/Switch/Loading/Errored/Reveal/dynamic) | `…/03-control-flow.md` |
| Stores (draft setters, merge/omit, projections, reconcile) | `…/04-stores.md` |
| Async data (async computations, Loading, isPending, latest) | `…/05-async-data.md` |
| Actions & optimistic UI | `…/06-actions-optimistic.md` |
| DOM (attributes, class, refs/directives, events) | `…/07-dom.md` |
| Dev-mode diagnostics & error codes | `…/08-dev-diagnostics.md` |
| TypeScript & JSX ownership (`jsxImportSource`) | `…/09-typescript-jsx.md` |

To refresh the docs: `git submodule update --remote vendor/solid`.

## The footgun list — read before writing any Solid code

### Imports & config
- `solid-js/web` → **`@solidjs/web`** (`render`, `hydrate`, `Portal`, `dynamic`, `Dynamic`, SSR).
- `solid-js/store` → **`solid-js`** (store APIs moved into core: `createStore`, `reconcile`, `snapshot`, `storePath`).
- `solid-js/h` / `solid-js/html` / `solid-js/universal` → `@solidjs/h` / `@solidjs/html` / `@solidjs/universal`.
- tsconfig: **`"jsxImportSource": "@solidjs/web"`** (`solid-js` no longer owns JSX runtime types).
  Import `JSX`, `ComponentProps` from `@solidjs/web`; use `Element` (not `JSX.Element`) from `solid-js` for renderer-neutral types.

### Props (the #1 AI-generated bug)
- **Pass values, not accessors:** `<X v={count()} />` ✅ — `<X v={count} />` ❌.
- **Never destructure props:** `function C(props)` + `props.v` ✅ — `function C({ v })` ❌ (kills reactivity, warns).
- To forward a getter (rare): `getValue={() => count()}` and document it.

### Effects are split (two args)
- `createEffect(compute, apply)` is the **only** form. Single-arg is an error.
  - `compute` tracks deps and returns a value (receives `prev`, `undefined` on first run).
  - `apply(value, prev)` runs untracked side effects; **return a cleanup fn** (no `onCleanup` inside).
- No `initialValue` arg (use a default param in `compute`). `createMemo`'s 2nd arg is now `options`.
- Error handling: `createEffect(compute, { effect, error })`.
- `{ defer: true }` skips the initial run (replaces `on(..., { defer })`).
- **`onMount` → `onSettled`** (returns cleanup; the canonical setup-and-teardown primitive).
- `on(...)` helper removed — the compute phase *is* the explicit dependency list.

### Batching / reads
- Writes are **batched by microtask**. After `setX(v)`, `x()` returns the **old** value until the
  next microtask or `flush()`. `batch` is removed. In tests: `setX(1); flush(); expect(x())…`.

### No writes / reads in owned scope (dev throws/warns)
- Writing a signal/store inside a memo, effect compute, or component body **throws**. Move writes to
  event handlers / `onSettled` / `untrack`. Narrow escape hatch: `createSignal(0, { ownedWrite: true })`.
- Reading reactive values at component top level **warns**. Read inside JSX, a memo, or `untrack`.

### Stores: draft-first
- Setter takes a draft callback you mutate in place: `setStore(s => { s.user.name = "B"; s.list.push(x); })`.
  `produce` is now the default — drop it. `createMutable` → `createStore` + draft setter.
- Returning a value = shallow replace (array index+length, object top-level diff) — use for filter/remove.
- Keyed reconciliation is a projection/`reconcile` feature, not a plain-setter feature:
  `setStore(s => { reconcile(serverData, "id")(s.todos); })`.
- `unwrap` → **`snapshot`**. `mergeProps` → **`merge`**, `splitProps` → **`omit`**.
  In `merge`/setters, **`undefined` is a real value** (it overrides, not "skip").
- Derived stores: `createProjection(fn, seed, {key})` (readonly) / `createStore(fn, seed)` (writable),
  mirroring `createMemo` / `createSignal(fn)`.

### Async = computations (no `createResource`)
- `const user = createMemo(() => fetchUser(id()))` — return a Promise/AsyncIterable from a computation.
- Wrap consumers in **`<Loading fallback={…}>`** (replaces `Suspense`). Pending reads route through it.
- `isPending(() => user())` for "refreshing…" indicators (place under the owning `Loading`).
- `latest(fn)` peeks in-flight values; `refresh(target)` re-runs a derived read (call from handlers/actions, not pure reads); `resolve(fn)` returns a Promise that settles.
- `<Loading on={key}>` re-shows the fallback on key change. Errors flow to **`<Errored>`** (no `resource.error`).
- `startTransition` / `useTransition` removed — transitions are built in.

### Actions & optimistic UI
- `action(function* (args) { …optimistic write…; yield apiCall(); refresh(source); })`.
- `createOptimistic` (signal) / `createOptimisticStore(srcFn, seed)` — writes revert when the transition completes.

### Control flow
- **`Index` → `<For each keyed={false}>`.** Callback shape depends on keying:
  - default / `keyed={true}`: `(item, i)` — `item` is a raw value, `i` is an **accessor**.
  - `keyed={false}`: `(item, i)` — `item` is an **accessor**, `i` is a plain number.
  - `keyed={t => t.id}`: both are accessors. Prefer literal keyed modes with function children.
- `<Repeat count={n} from={?}>` — count/range, no diffing; child gets a **plain number** `i`. Good for skeletons/windowing and store-backed lists.
- `<Show>` / `<Match>` function children: non-keyed receive an **accessor** (call it); `keyed` receive a raw value.
- `Suspense`→`Loading`, `ErrorBoundary`→`Errored`, `SuspenseList`→`Reveal` (`order="sequential"|"together"|"natural"`, `collapsed` is sequential-only).
- `createDynamic(src, props)` → **`dynamic(src)`** factory returning a stable `Component`; `<Dynamic component={…}>` JSX wrapper still works (thin delegate). Import from `@solidjs/web`.

### DOM / JSX
- HTML standards: built-in attributes are **lowercase** (`tabindex`, not `tabIndex`) and set as attributes.
  Event handlers stay camelCase (`onClick`). Booleans are presence/absence (`muted={false}` removes it).
- **`classList` removed** → `class` accepts string | object (toggle by truthiness) | array. Don't build
  class strings by hand: `class={["card", props.class, { active: isActive() }]}`.
- Removed namespaces: `attr:`, `bool:`, `on:`, `oncapture:`, tolerated `class:`/`style:`. `/*@once*/` gone
  (use reactive JSX, `defaultValue`-style DOM props for initial state, or `untrack` for rare one-time JS reads).
- **`use:` directives removed → ref factories:** `<input ref={autofocus} />`,
  `<button ref={tooltip({content:"Save"})} />`, compose with arrays `ref={[a, b]}`. Refs are functions (no ref objects).
  Native listener options go in a ref callback: `ref={el => el.addEventListener(type, h, opts)}`.

### Context
- `Context.Provider` removed — **the context IS the provider**: `<ThemeContext value="dark">…</ThemeContext>`.
- `createContext<T>()` (no default) is typed `Context<T>`: `useContext` returns `T` and throws
  `ContextNotFoundError` if no Provider. **Drop the `useX`-with-throw wrapper hooks** — no longer needed.
  Use the default form only for primitive fallbacks (theme/locale). For app-wide state, use a module-scope signal/store, not Context.

### Ownership
- `createRoot` is **owned by its parent by default** (disposed with it). Detach explicitly with
  `runWithOwner(null, fn)` for module singletons. Reactive primitives need an owner (wrap tests in `createRoot`).

## Misc renames
`equalFn`→`isEqual`, `getListener`→`getObserver`, `indexArray`→`mapArray`, `createSelector`→`createProjection`.
`createDeferred`, `enableScheduling`, `writeSignal`, `resetErrorBoundaries`, `clearDelegatedEvents` are gone.

## When debugging
Check the console for dev diagnostic **codes** (`STRICT_READ_UNTRACKED`, `REACTIVE_WRITE_IN_OWNED_SCOPE`,
`PENDING_ASYNC_UNTRACKED_READ`, `ASYNC_OUTSIDE_LOADING_BOUNDARY`, `NO_OWNER_EFFECT`, …) and look them up
in `…/08-dev-diagnostics.md`. `DEV.diagnostics.subscribe()` / `.capture()` exist for tooling/tests.
