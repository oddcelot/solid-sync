export function relativeTime(ts: number | null | undefined, now: number): string {
  if (!ts) return "never";
  const s = Math.max(0, Math.floor((now - ts) / 1000));
  if (s < 3) return "just now";
  if (s < 60) return `${s}s ago`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

// The sync revision is an opaque token (currently a JSON blob). Show a short,
// stable fingerprint that still changes visibly whenever the revision advances.
export function revisionLabel(rev: string | null | undefined): string {
  if (!rev) return "—";
  const compact = rev.replace(/[^a-zA-Z0-9]/g, "").slice(-6).toUpperCase();
  return compact ? `#${compact}` : "—";
}

export function bytes(n: number | null | undefined): string {
  const v = n ?? 0;
  if (v < 1024) return `${v} B`;
  if (v < 1024 * 1024) return `${(v / 1024).toFixed(1)} KB`;
  return `${(v / (1024 * 1024)).toFixed(1)} MB`;
}
