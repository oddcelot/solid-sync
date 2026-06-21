import { Show } from "solid-js";
import { sync } from "../state/sync";

export default function Toolbar() {
  const canSync = () => sync.remoteConfigured() && sync.online();

  return (
    <div class="flex items-center gap-3 flex-wrap">
      <Show
        when={sync.remoteConfigured()}
        fallback={
          <span class="text-[0.85rem] text-muted">
            Local-only — configure a remote to sync →
          </span>
        }
      >
        <label
          class="inline-flex items-center gap-[0.4rem] text-[0.85rem] text-muted cursor-pointer select-none"
          title="Simulate losing connectivity"
        >
          <input
            type="checkbox"
            class="[accent-color:#2f81f7]"
            checked={sync.online()}
            onChange={(e) => sync.setOnline(e.currentTarget.checked)}
          />
          <span class={sync.online() ? "i-ph-wifi-high" : "i-ph-wifi-slash"} />
          <span>{sync.online() ? "Online" : "Offline"}</span>
        </label>

        <label
          class="inline-flex items-center gap-[0.4rem] text-[0.85rem] text-muted cursor-pointer select-none"
          title="Continuously pull remote changes and push local edits"
        >
          <input
            type="checkbox"
            class="[accent-color:#2f81f7]"
            checked={sync.autoSync()}
            onChange={(e) => sync.setAutoSync(e.currentTarget.checked)}
          />
          <span>Auto-sync</span>
        </label>

        <div class="flex gap-[0.4rem]">
          <button
            class="btn"
            type="button"
            disabled={!canSync() || sync.syncing()}
            onClick={() => void sync.pullNow()}
          >
            <span class="i-ph-arrow-down" />
            Pull
          </button>
          <button
            class="btn"
            type="button"
            disabled={!canSync() || sync.syncing()}
            onClick={() => void sync.pushNow()}
          >
            <span class="i-ph-arrow-up" />
            Push {sync.pending() > 0 ? `(${sync.pending()})` : ""}
          </button>
          <button
            class="btn btn-primary"
            type="button"
            disabled={!canSync() || sync.syncing()}
            onClick={() => void sync.syncNow()}
          >
            <span class="i-ph-arrows-clockwise" />
            Sync now
          </button>
        </div>
      </Show>
    </div>
  );
}
