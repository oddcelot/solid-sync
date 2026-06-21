import { Errored, Loading, onSettled } from "solid-js";
import { sync } from "./state/sync";
import Toolbar from "./components/Toolbar";
import TodoBoard from "./components/TodoBoard";
import SyncInspector from "./components/SyncInspector";
import RemoteConfig from "./components/RemoteConfig";

export default function App() {
  // Pull initial stats once the tree has settled (DB connected).
  onSettled(() => {
    void sync.refreshStats();
  });

  return (
    <div class="shell">
      <header class="topbar">
        <div class="brand">
          <h1>Sync Lab</h1>
          <p>Local-first tasks on SolidJS 2.0 + Turso embedded sync</p>
        </div>
        <Toolbar />
      </header>

      <main class="layout">
        <Errored
          fallback={(err, reset) => (
            <section class="board fatal">
              <h2>Couldn't open the database</h2>
              <pre>{err instanceof Error ? err.message : String(err)}</pre>
              <button class="btn primary" type="button" onClick={reset}>
                Retry
              </button>
            </section>
          )}
        >
          <Loading fallback={<section class="board loading">Booting local database…</section>}>
            <TodoBoard />
          </Loading>
        </Errored>

        <aside class="sidebar">
          <SyncInspector />
          <RemoteConfig />
        </aside>
      </main>
    </div>
  );
}
