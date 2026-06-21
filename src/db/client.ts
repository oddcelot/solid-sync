import { connect, type Database } from "@tursodatabase/sync-wasm/vite";

// In the browser dev build, this path is a key into a localStorage-backed VFS;
// the production build persists the same files to OPFS. Either way the database
// survives reloads — that's the "local-first" half of the demo.
const DB_PATH = "solid-sync.db";
const REMOTE_KEY = "solid-sync:remote";

export type RemoteConfig = { url: string; authToken: string };

// The sync engine calls `url()` / `authToken()` outside any reactive scope, so
// the engine reads these plain mirrors rather than signals. The sync store keeps
// them in step with its reactive `online` state.
let engineOnline = true;
// Stays false until the initial connect resolves. While false, `url()` returns
// null so `connect()` opens in deferred-sync mode and never blocks boot on the
// network — the first post-boot pull bootstraps from the remote instead.
let booted = false;
let remote: RemoteConfig | null = loadRemote();

export function setEngineOnline(value: boolean): void {
  engineOnline = value;
}

export function getRemote(): RemoteConfig | null {
  return remote;
}

export function hasRemote(): boolean {
  return remote != null && remote.url.trim() !== "";
}

// Default remote from .env (build-time), used when the user hasn't configured
// one in the UI. Lets the demo auto-connect out of the box.
function envRemote(): RemoteConfig | null {
  const url = import.meta.env.VITE_TURSO_URL?.trim();
  if (!url) return null;
  return { url, authToken: import.meta.env.VITE_TURSO_AUTH_TOKEN?.trim() ?? "" };
}

function loadRemote(): RemoteConfig | null {
  try {
    const raw = localStorage.getItem(REMOTE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as RemoteConfig;
      if (parsed.url?.trim()) return parsed;
    }
  } catch {
    // Fall through to the .env default.
  }
  return envRemote();
}

export function saveRemote(config: RemoteConfig | null): void {
  remote = config && config.url.trim() ? config : null;
  if (remote) localStorage.setItem(REMOTE_KEY, JSON.stringify(remote));
  else localStorage.removeItem(REMOTE_KEY);
}

let dbPromise: Promise<Database> | null = null;

export function getDb(): Promise<Database> {
  if (!dbPromise) dbPromise = openDb();
  return dbPromise;
}

async function openDb(): Promise<Database> {
  const db = await connect({
    path: DB_PATH,
    // Passing `url` as a *function* (rather than a string) opts into Turso's
    // deferred-sync mode: the engine is created with sync capability even when
    // the function currently returns null, so local writes are journaled (CDC)
    // and `stats()` works while offline. Sync "switches on" whenever the
    // function returns a URL again — which is exactly our offline toggle.
    url: () => (booted && engineOnline && hasRemote() ? remote!.url : null),
    authToken: async () => remote?.authToken ?? "",
    clientName: "solid-sync-web",
  });

  // Mirrors src/db/schema.ts (the Drizzle source of truth). drizzle-kit can't
  // migrate the in-browser WASM engine, so the boot DDL is applied here by hand
  // — keep it in step with the schema when columns change (`pnpm db:generate`
  // shows the canonical SQL).
  await db.exec(`
    CREATE TABLE IF NOT EXISTS todos (
      id         TEXT    PRIMARY KEY,
      title      TEXT    NOT NULL,
      done       INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    )
  `);

  // Boot is done — `url()` may now hand the engine a real URL so the next
  // pull/push (and the auto-sync loop) bootstraps and syncs against the remote.
  booted = true;
  return db;
}
