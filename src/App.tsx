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
    <div class="max-w-[1100px] mx-auto px-5 pt-6 pb-12">
      <header class="flex flex-wrap gap-4 items-center justify-between pb-5 border-b border-default">
        <div>
          <h1 class="m-0 text-[1.45rem] tracking-[-0.02em]">Sync Lab</h1>
          <p class="mt-[0.2rem] mb-0 text-muted text-[0.85rem]">
            Local-first tasks on SolidJS 2.0 + Turso embedded sync
          </p>
        </div>
        <Toolbar />
      </header>

      <main class="grid grid-cols-[minmax(0,1fr)_340px] max-[820px]:grid-cols-1 gap-5 mt-6">
        <Errored
          fallback={(err, reset) => (
            <section class="card p-[1.1rem] text-muted">
              <h2 class="mt-0">Couldn't open the database</h2>
              <pre class="whitespace-pre-wrap text-[0.8rem] text-danger">
                {err instanceof Error ? err.message : String(err)}
              </pre>
              <button class="btn btn-primary" type="button" onClick={reset}>
                <span class="i-ph-arrow-clockwise" />
                Retry
              </button>
            </section>
          )}
        >
          <Loading
            fallback={<section class="card p-[1.1rem] text-muted">Booting local database…</section>}
          >
            <TodoBoard />
          </Loading>
        </Errored>

        <aside class="flex flex-col gap-4">
          <SyncInspector />
          <RemoteConfig />
        </aside>
      </main>
    </div>
  );
}
