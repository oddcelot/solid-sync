import { Show } from "solid-js";
import { sync } from "../state/sync";

export default function Toolbar() {
  const canSync = () => sync.remoteConfigured() && sync.online();

  return (
    <div class="toolbar">
      <Show
        when={sync.remoteConfigured()}
        fallback={<span class="hint">Local-only — configure a remote to sync →</span>}
      >
        <label class="switch" title="Simulate losing connectivity">
          <input
            type="checkbox"
            checked={sync.online()}
            onChange={(e) => sync.setOnline(e.currentTarget.checked)}
          />
          <span>{sync.online() ? "Online" : "Offline"}</span>
        </label>

        <label class="switch" title="Continuously pull remote changes and push local edits">
          <input
            type="checkbox"
            checked={sync.autoSync()}
            onChange={(e) => sync.setAutoSync(e.currentTarget.checked)}
          />
          <span>Auto-sync</span>
        </label>

        <div class="toolbar-actions">
          <button class="btn" type="button" disabled={!canSync() || sync.syncing()} onClick={() => void sync.pullNow()}>
            Pull
          </button>
          <button class="btn" type="button" disabled={!canSync() || sync.syncing()} onClick={() => void sync.pushNow()}>
            Push {sync.pending() > 0 ? `(${sync.pending()})` : ""}
          </button>
          <button class="btn primary" type="button" disabled={!canSync() || sync.syncing()} onClick={() => void sync.syncNow()}>
            Sync now
          </button>
        </div>
      </Show>
    </div>
  );
}
