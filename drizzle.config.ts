import { defineConfig } from "drizzle-kit";

// The WASM sync engine runs in the browser with no Node-side connection, so
// drizzle-kit can't `push`/`migrate` live — use it only to `generate` SQL from
// schema.ts (`pnpm db:generate`). Apply the generated DDL via the boot
// `db.exec` in src/db/client.ts.
export default defineConfig({
  dialect: "sqlite",
  schema: "./src/db/schema.ts",
  out: "./drizzle",
});
