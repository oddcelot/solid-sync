import { For, Show, Switch, Match } from "solid-js";
import { sync, type SyncStatus, type SyncEventKind } from "../state/sync";
import { bytes, relativeTime, revisionLabel } from "../lib/format";

// Turso's stats expose pull/push times as unix *seconds*; relativeTime works in ms.
const toMs = (s: number | null | undefined) => (s ? s * 1000 : s);

const STATUS_CLASS: Record<SyncStatus, string> = {
  local: "",
  offline: "text-warn border-warn/50",
  syncing: "text-info border-info/50",
  error: "text-danger border-danger/50",
  synced: "text-accent border-accent/50",
};

const KIND_TEXT: Record<SyncEventKind, string> = {
  push: "text-accent",
  pull: "text-info",
  error: "text-danger",
  info: "",
};

function StatusBadge() {
  return (
    <span class={["badge", STATUS_CLASS[sync.status()]]}>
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
    <div class={["stat", props.accent && "border-warn/60"]}>
      <span class="block text-[0.68rem] uppercase tracking-[0.04em] text-muted">{props.label}</span>
      <span class="block text-[1.05rem] [font-variant-numeric:tabular-nums] mt-[0.15rem]">
        {props.value}
      </span>
    </div>
  );
}

export default function SyncInspector() {
  return (
    <section class="card p-4">
      <header class="flex items-center justify-between">
        <h2 class="m-0 text-base">Sync inspector</h2>
        <StatusBadge />
      </header>

      <div class="grid grid-cols-2 gap-2 my-[0.9rem]">
        <Stat label="Pending changes" value={String(sync.pending())} accent={sync.pending() > 0} />
        <Stat label="Last pull" value={relativeTime(toMs(sync.stats()?.lastPullUnixTime), sync.now())} />
        <Stat label="Last push" value={relativeTime(toMs(sync.stats()?.lastPushUnixTime), sync.now())} />
        <Stat label="Sent" value={bytes(sync.stats()?.networkSentBytes)} />
        <Stat label="Received" value={bytes(sync.stats()?.networkReceivedBytes)} />
        <Stat label="Revision" value={revisionLabel(sync.stats()?.revision)} />
      </div>

      <Show when={sync.lastError()}>
        {(err) => (
          <p class="text-[0.78rem] text-danger bg-danger/12 rounded-[0.4rem] px-[0.55rem] py-[0.4rem] mb-[0.6rem]">
            {err()}
          </p>
        )}
      </Show>

      <h3 class="text-[0.75rem] uppercase tracking-[0.04em] text-muted mt-[0.6rem] mb-[0.4rem]">
        Activity
      </h3>
      <ul class="list-none m-0 p-0 flex flex-col gap-1 max-h-[220px] overflow-y-auto">
        <Show
          when={sync.events.length > 0}
          fallback={<li class="text-muted text-[0.78rem]">No sync activity yet.</li>}
        >
          <For each={sync.events}>
            {(event) => (
              <li class="flex gap-2 text-[0.78rem] px-[0.1rem] py-1 border-b border-default/60">
                <span class="text-muted whitespace-nowrap [font-variant-numeric:tabular-nums] min-w-[64px]">
                  {relativeTime(event.at, sync.now())}
                </span>
                <span class={KIND_TEXT[event.kind]}>{event.text}</span>
              </li>
            )}
          </For>
        </Show>
      </ul>
    </section>
  );
}
