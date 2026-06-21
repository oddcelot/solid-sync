// Tiny event bus to decouple the sync controller from the todos store.
// The sync loop pulls remote changes into the local DB and emits "remote-change";
// the todos store listens and re-reads. This avoids a sync <-> todos import cycle.

type Handler = () => void;

const handlers = new Set<Handler>();

export function onRemoteChange(handler: Handler): () => void {
  handlers.add(handler);
  return () => handlers.delete(handler);
}

export function emitRemoteChange(): void {
  for (const handler of handlers) handler();
}
