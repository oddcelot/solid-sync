import { action, createOptimisticStore, refresh } from "solid-js";
import { asc, desc, eq } from "drizzle-orm";
import { detachedRoot } from "../lib/reactive-root";
import { onRemoteChange } from "../lib/bus";
import { db } from "../db/orm";
import { todos as todosTable, type Todo } from "../db/schema";
import { onWriteCommitted } from "./sync";

export type { Todo };

async function loadTodos(): Promise<Todo[]> {
  // Drizzle maps the integer `done` column back to a boolean, so no manual
  // row reshaping. Pending todos first (done asc), newest first within each.
  return db
    .select()
    .from(todosTable)
    .orderBy(asc(todosTable.done), desc(todosTable.createdAt));
}

function build() {
  // Derived optimistic store: the authoritative value is the async DB read
  // (reconciled by `id`), while action writes show instantly and revert/merge
  // when the transition settles. Reading `todos` under <Loading> suspends until
  // the first read resolves; `refresh(todos)` re-runs the query after a write.
  const [todos, setTodos] = createOptimisticStore<Todo[]>(() => loadTodos(), []);

  const addTodo = action(function* (title: string) {
    const text = title.trim();
    if (!text) return;
    const now = Date.now();
    const todo: Todo = { id: crypto.randomUUID(), title: text, done: false, createdAt: now, updatedAt: now };

    setTodos((draft) => {
      draft.unshift(todo);
    });

    // `.execute()` is required, not optional: Drizzle query builders are lazy
    // thenables (not real Promises), and Solid's action generator only drives
    // genuine Promises — yielding the bare builder silently never runs the
    // write. `.execute()` returns a real Promise so the insert actually fires.
    yield db.insert(todosTable).values(todo).execute();

    refresh(todos);
    onWriteCommitted();
  });

  const toggleTodo = action(function* (id: string) {
    const now = Date.now();
    let nextDone = false;
    setTodos((draft) => {
      const todo = draft.find((t) => t.id === id);
      if (todo) {
        todo.done = !todo.done;
        todo.updatedAt = now;
        nextDone = todo.done;
      }
    });

    yield db.update(todosTable).set({ done: nextDone, updatedAt: now }).where(eq(todosTable.id, id)).execute();

    refresh(todos);
    onWriteCommitted();
  });

  const deleteTodo = action(function* (id: string) {
    setTodos((draft) => {
      const i = draft.findIndex((t) => t.id === id);
      if (i >= 0) draft.splice(i, 1);
    });

    yield db.delete(todosTable).where(eq(todosTable.id, id)).execute();

    refresh(todos);
    onWriteCommitted();
  });

  const clearCompleted = action(function* () {
    setTodos((draft) => {
      for (let i = draft.length - 1; i >= 0; i--) if (draft[i].done) draft.splice(i, 1);
    });

    yield db.delete(todosTable).where(eq(todosTable.done, true)).execute();

    refresh(todos);
    onWriteCommitted();
  });

  // A pull applied remote rows straight into the local DB — re-read so the UI
  // reflects another device's edits.
  onRemoteChange(() => refresh(todos));

  return { todos, addTodo, toggleTodo, deleteTodo, clearCompleted };
}

export const todosStore = detachedRoot(build);
