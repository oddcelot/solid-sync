# solid-sync — Sync Lab

A local-first task board showcasing **Turso embedded sync** running in the browser
(`@tursodatabase/sync-wasm`) on top of **SolidJS 2.0 (beta)**.

Writes hit an in-browser SQLite database instantly and persist across reloads. When a Turso
Cloud database is configured, a sync controller pushes/pulls in the background and a live
**Sync Inspector** visualizes pending changes, last push/pull, bytes transferred, and revision.
An **Offline** toggle lets you accumulate local changes and watch them drain on reconnect.

## Run

```sh
pnpm install
pnpm dev      # http://localhost:5173
```

Add tasks — they persist with no server. To enable sync, either:

- **`.env.local` (auto-connect):** copy `.env.example` to `.env.local` and set `VITE_TURSO_URL` +
  `VITE_TURSO_AUTH_TOKEN`. The app connects on load. (`.env.local` is gitignored.)
- **In-app:** open **Turso Cloud** in the sidebar and paste a URL + token. This overrides the
  `.env.local` default and is stored in this browser's localStorage; saving reloads to open a
  fresh sync engine.

> **Token exposure.** Per [Vite's env docs](https://vite.dev/guide/env-and-mode#env-variables),
> `VITE_`-prefixed vars are inlined into the client bundle at build time. That's unavoidable here:
> a browser-direct Turso client has no backend to hide the token behind, so it's a public
> operational credential (like a Supabase anon key). Use a **least-privilege, rotatable** token.
> For production, mint short-lived tokens from a backend/edge function and return them via the
> `authToken: async () => …` function in `src/db/client.ts` (already wired for this).

```sh
pnpm typecheck
pnpm build && pnpm preview
```

## What it demonstrates

**Turso**: browser WASM embedded replica, local persistence, deferred sync (`url` as a
function), `push`/`pull`, `stats()` (CDC/revision/bytes), offline-first writes.

**Solid 2.0**: draft-first + optimistic stores (`createOptimisticStore`), `action` + `refresh`,
async-in-computation surfaced through `<Loading>`/`<Errored>`, split effects (`createEffect`
two-arg) for the auto-pull loop, `<For>`/`<Show>`/`<Switch>`, and detached module-singleton
state via `runWithOwner(null)`.

## Two non-obvious setup requirements

1. **Cross-origin isolation.** The WASM build uses threads (SharedArrayBuffer), so the page must
   be cross-origin isolated. `vite.config.ts` sends `Cross-Origin-Opener-Policy: same-origin` and
   `Cross-Origin-Embedder-Policy: require-corp` for both `dev` and `preview`. Any production host
   must send the same headers.
2. **Pinned emnapi.** `pnpm-workspace.yaml` pins `@emnapi/core`/`@emnapi/runtime`/`@emnapi/wasi-threads`
   to the 1.8.x line. Otherwise pnpm resolves a newer emnapi whose worker-threadpool init is
   incompatible with the copy the Turso package pins, and the WASM boot dies on `whenLoaded`.

See [AGENTS.md](./AGENTS.md) for the Solid 2.0 conventions this project follows.
