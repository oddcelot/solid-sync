import { drizzle } from "drizzle-orm/sqlite-proxy";
import { getDb } from "./client";
import * as schema from "./schema";

// Drizzle has no first-party driver for @tursodatabase/sync-wasm, so we bridge
// through the `sqlite-proxy` adapter: an async (sql, params, method) callback.
// Crucially we route through the sync engine's own `prepare` — NOT a raw inner
// connection — so local writes stay journaled as CDC and get pushed to the
// remote by the sync loop. That journaling is the whole local-first mechanism.
//
// sqlite-proxy expects rows as positional value arrays (not objects), which is
// what `Statement.raw(true)` returns.
export const db = drizzle<typeof schema>(
  async (sql, params, method) => {
    const conn = await getDb();
    const stmt = await conn.prepare(sql);

    if (method === "run") {
      await stmt.run(...params);
      return { rows: [] };
    }

    stmt.raw(true);
    if (method === "get") {
      const row = await stmt.get(...params);
      return { rows: row ?? [] };
    }

    // "all" | "values"
    return { rows: await stmt.all(...params) };
  },
  { schema },
);
