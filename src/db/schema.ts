import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";

// Single source of truth for the schema. `drizzle-kit generate` reads this to
// author migration SQL; the runtime boot DDL in `client.ts` mirrors it because
// the WASM sync engine has no Node-side connection for drizzle-kit to migrate
// against. Keep the two in step when you add tables/columns.
export const todos = sqliteTable("todos", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  // boolean mode maps JS booleans <-> 0/1 stored integers, so the rest of the
  // app never touches the integer encoding.
  done: integer("done", { mode: "boolean" }).notNull().default(false),
  createdAt: integer("created_at").notNull(),
  updatedAt: integer("updated_at").notNull(),
});

export type Todo = typeof todos.$inferSelect;
export type NewTodo = typeof todos.$inferInsert;
