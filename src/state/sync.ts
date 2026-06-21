import { createEffect, createMemo, createSignal, createStore, untrack } from "solid-js";
import { detachedRoot } from "../lib/reactive-root";
import { emitRemoteChange } from "../lib/bus";
import { getDb, hasRemote, saveRemote, setEngineOnline, type RemoteConfig } from "../db/client";

// Subset of @tursodatabase/sync-common's DatabaseStats we surface in the UI.
// Declared locally because the package is a transitive dep with no stable
// import path of its own.
export type DatabaseStats = {
  cdcOperations: number;
  lastPullUnixTime: number;
  lastPushUnixTime: number | null;
  revision: string | null;
  networkSentBytes: number;
  networkReceivedBytes: number;
};

export type SyncStatus = "local" | "offline" | "syncing" | "error" | "synced";
export type SyncEventKind = "push" | "pull" | "error" | "info";
export type SyncEvent = { id: number; at: number; kind: SyncEventKind; text: string };

const errorMessage = (e: unknown) => (e instanceof Error ? e.message : String(e));
const AUTO_SYNC_INTERVAL_MS = 5000;

function build() {
  const [online, setOnlineSig] = createSignal(true);
  const [autoSync, setAutoSync] = createSignal(true);
  const [syncing, setSyncing] = createSignal(false);
  const [stats, setStats] = createSignal<DatabaseStats | null>(null);
  const [lastError, setLastError] = createSignal<string | null>(null);
  const [remoteConfigured, setRemoteConfigured] = createSignal(hasRemote());
  const [events, setEvents] = createStore<SyncEvent[]>([]);

  // Ticks once a second so "last push 3s ago" style labels stay fresh without
  // each consumer wiring its own timer.
  const [now, setNow] = createSignal(Date.now());

  let eventId = 0;
  function log(kind: SyncEventKind, text: string) {
    setEvents((list) => {
      list.unshift({ id: ++eventId, at: Date.now(), kind, text });
      if (list.length > 40) list.length = 40;
    });
  }

  async function refreshStats() {
    try {
      const db = await getDb();
      setStats(await db.stats());
    } catch {
      // Engine has no stats in pure local mode (no remote ever configured).
    }
  }

  // `silent` suppresses no-op logging so the routine 5s auto-sync poll doesn't
  // flood the activity feed — only real pushes, real pulls, and errors show.
  // These are imperative point-in-time guards (also invoked from the auto-sync
  // effect), so reads are untracked — the loop's reactivity lives in the
  // effect's compute, not here.
  const canSync = () => untrack(() => online() && remoteConfigured() && !syncing());
  const pendingCount = () => untrack(() => stats()?.cdcOperations ?? 0);

  async function pushNow(silent = false) {
    if (!canSync()) return;
    if (pendingCount() < 1) {
      if (!silent) log("info", "nothing to push");
      return;
    }
    setSyncing(true);
    setLastError(null);
    try {
      const db = await getDb();
      await db.push();
      log("push", "pushed local changes");
    } catch (e) {
      setLastError(errorMessage(e));
      log("error", `push failed — ${errorMessage(e)}`);
    } finally {
      await refreshStats();
      setSyncing(false);
    }
  }

  async function pullNow(silent = false) {
    if (!canSync()) return;
    setSyncing(true);
    setLastError(null);
    try {
      const db = await getDb();
      const changed = await db.pull();
      if (changed) {
        log("pull", "pulled remote changes");
        emitRemoteChange();
      } else if (!silent) {
        log("pull", "already up to date");
      }
    } catch (e) {
      setLastError(errorMessage(e));
      log("error", `pull failed — ${errorMessage(e)}`);
    } finally {
      await refreshStats();
      setSyncing(false);
    }
  }

  async function syncNow(silent = false) {
    await pullNow(silent);
    await pushNow(silent);
  }

  // Debounce pushes triggered by rapid edits into one network round-trip.
  let pushTimer: ReturnType<typeof setTimeout> | undefined;
  function schedulePush() {
    clearTimeout(pushTimer);
    pushTimer = setTimeout(() => void pushNow(), 700);
  }

  const autoActive = () => untrack(() => online() && autoSync() && remoteConfigured());

  function setOnline(value: boolean) {
    setEngineOnline(value);
    setOnlineSig(value);
    log("info", value ? "back online" : "working offline");
    if (value && untrack(() => autoSync() && remoteConfigured())) queueMicrotask(() => void syncNow());
  }

  // Called by the todos store after a committed local write.
  function onWriteCommitted() {
    void refreshStats();
    if (autoActive()) schedulePush();
  }

  function configureRemote(config: RemoteConfig | null) {
    saveRemote(config);
    setRemoteConfigured(hasRemote());
    // Reconnecting cleanly (bootstrap, auth) is simplest with a fresh engine.
    location.reload();
  }

  const pending = createMemo(() => stats()?.cdcOperations ?? 0);

  const status = createMemo<SyncStatus>(() => {
    if (!remoteConfigured()) return "local";
    if (!online()) return "offline";
    if (syncing()) return "syncing";
    if (lastError()) return "error";
    return "synced";
  });

  // Auto-sync: while online, auto-sync is on, and a remote is configured, run a
  // full sync (push pending, then pull) on enable and on a fixed interval.
  // Split-effect form — the compute tracks the gating signals; the apply starts
  // the timer and returns a cleanup that stops it when any gate flips. Overlap
  // is prevented by the `syncing()` guard inside push/pull.
  createEffect(
    () => ({ on: online(), auto: autoSync(), configured: remoteConfigured() }),
    (gate) => {
      if (!(gate.on && gate.auto && gate.configured)) return;
      void syncNow(true);
      const id = setInterval(() => void syncNow(true), AUTO_SYNC_INTERVAL_MS);
      return () => clearInterval(id);
    },
  );

  // Relative-time ticker.
  createEffect(
    () => true,
    () => {
      const id = setInterval(() => setNow(Date.now()), 1000);
      return () => clearInterval(id);
    },
  );

  return {
    online,
    autoSync,
    syncing,
    stats,
    lastError,
    remoteConfigured,
    events,
    now,
    pending,
    status,
    setOnline,
    setAutoSync,
    pushNow,
    pullNow,
    syncNow,
    refreshStats,
    onWriteCommitted,
    configureRemote,
  };
}

export const sync = detachedRoot(build);

export function onWriteCommitted() {
  sync.onWriteCommitted();
}
