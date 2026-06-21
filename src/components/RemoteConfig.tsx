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
    <section class="remote">
      <header class="remote-head" onClick={() => setOpen((v) => !v)}>
        <h2>Turso Cloud</h2>
        <span class="remote-state">{sync.remoteConfigured() ? "connected" : "not configured"}</span>
      </header>

      <Show when={open()}>
        <form class="remote-form" onSubmit={save}>
          <label>
            Database URL
            <input
              type="text"
              placeholder="libsql://your-db.turso.io"
              value={url()}
              onInput={(e) => setUrl(e.currentTarget.value)}
            />
          </label>
          <label>
            Auth token
            <input
              type="password"
              placeholder="eyJhbGci…"
              value={token()}
              onInput={(e) => setToken(e.currentTarget.value)}
            />
          </label>
          <div class="remote-actions">
            <button class="btn primary" type="submit">
              {sync.remoteConfigured() ? "Reconnect" : "Connect"}
            </button>
            <Show when={sync.remoteConfigured()}>
              <button class="btn ghost danger" type="button" onClick={() => sync.configureRemote(null)}>
                Disconnect
              </button>
            </Show>
          </div>
          <p class="remote-note">
            Stored in this browser only. Saving reloads to open a fresh sync engine. Without a remote the
            app still works fully offline.
          </p>
        </form>
      </Show>
    </section>
  );
}
