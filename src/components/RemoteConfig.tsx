import { createSignal, Show } from "solid-js";
import { getRemote } from "../db/client";
import { sync } from "../state/sync";

export default function RemoteConfig() {
  const existing = getRemote();
  const [url, setUrl] = createSignal(existing?.url ?? "");
  const [token, setToken] = createSignal(existing?.authToken ?? "");
  const [open, setOpen] = createSignal(!existing);

  const save = (e: Event) => {
    e.preventDefault();
    if (!url().trim()) return;
    sync.configureRemote({ url: url().trim(), authToken: token().trim() });
  };

  return (
    <section class="card p-4">
      <header
        class="flex items-center justify-between cursor-pointer"
        onClick={() => setOpen((v) => !v)}
      >
        <h2 class="m-0 text-base">Turso Cloud</h2>
        <span class="text-[0.75rem] text-muted">
          {sync.remoteConfigured() ? "connected" : "not configured"}
        </span>
      </header>

      <Show when={open()}>
        <form class="flex flex-col gap-[0.6rem] mt-[0.8rem]" onSubmit={save}>
          <label class="flex flex-col gap-[0.3rem] text-[0.78rem] text-muted">
            Database URL
            <input
              class="field"
              type="text"
              placeholder="libsql://your-db.turso.io"
              value={url()}
              onInput={(e) => setUrl(e.currentTarget.value)}
            />
          </label>
          <label class="flex flex-col gap-[0.3rem] text-[0.78rem] text-muted">
            Auth token
            <input
              class="field"
              type="password"
              placeholder="eyJhbGci…"
              value={token()}
              onInput={(e) => setToken(e.currentTarget.value)}
            />
          </label>
          <div class="flex gap-2">
            <button class="btn btn-primary" type="submit">
              <span class="i-ph-plugs-connected" />
              {sync.remoteConfigured() ? "Reconnect" : "Connect"}
            </button>
            <Show when={sync.remoteConfigured()}>
              <button
                class="btn btn-ghost btn-danger"
                type="button"
                onClick={() => sync.configureRemote(null)}
              >
                <span class="i-ph-plugs" />
                Disconnect
              </button>
            </Show>
          </div>
          <p class="text-[0.72rem] text-muted leading-[1.4] mt-[0.2rem] mb-0">
            Stored in this browser only. Saving reloads to open a fresh sync engine. Without a remote the
            app still works fully offline.
          </p>
        </form>
      </Show>
    </section>
  );
}
