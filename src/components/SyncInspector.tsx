import { For, Show, Switch, Match } from "solid-js";
import { sync } from "../state/sync";
import { bytes, relativeTime, revisionLabel } from "../lib/format";

// Turso's stats expose pull/push times as unix *seconds*; relativeTime works in ms.
const toMs = (s: number | null | undefined) => (s ? s * 1000 : s);

function StatusBadge() {
  return (
    <span class={["badge", `badge-${sync.status()}`]}>
      <Switch>
        <Match when={sync.status() === "local"}>Local-only</Match>
        <Match when={sync.status() === "offline"}>Offline</Match>
        <Match when={sync.status() === "syncing"}>Syncing…</Match>
        <Match when={sync.status() === "error"}>Error</Match>
        <Match when={sync.status() === "synced"}>Synced</Match>
      </Switch>
    </span>
  );
}

function Stat(props: { label: string; value: string; accent?: boolean }) {
  return (
    <div class={["stat", { accent: !!props.accent }]}>
      <span class="stat-label">{props.label}</span>
      <span class="stat-value">{props.value}</span>
    </div>
  );
}

export default function SyncInspector() {
  return (
    <section class="inspector">
      <header class="inspector-head">
        <h2>Sync inspector</h2>
        <StatusBadge />
      </header>

      <div class="stat-grid">
        <Stat label="Pending changes" value={String(sync.pending())} accent={sync.pending() > 0} />
        <Stat label="Last pull" value={relativeTime(toMs(sync.stats()?.lastPullUnixTime), sync.now())} />
        <Stat label="Last push" value={relativeTime(toMs(sync.stats()?.lastPushUnixTime), sync.now())} />
        <Stat label="Sent" value={bytes(sync.stats()?.networkSentBytes)} />
        <Stat label="Received" value={bytes(sync.stats()?.networkReceivedBytes)} />
        <Stat label="Revision" value={revisionLabel(sync.stats()?.revision)} />
      </div>

      <Show when={sync.lastError()}>
        {(err) => <p class="inspector-error">{err()}</p>}
      </Show>

      <h3 class="log-title">Activity</h3>
      <ul class="log">
        <Show when={sync.events.length > 0} fallback={<li class="log-empty">No sync activity yet.</li>}>
          <For each={sync.events}>
            {(event) => (
              <li class={["log-row", `log-${event.kind}`]}>
                <span class="log-time">{relativeTime(event.at, sync.now())}</span>
                <span class="log-text">{event.text}</span>
              </li>
            )}
          </For>
        </Show>
      </ul>
    </section>
  );
}
