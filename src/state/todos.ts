import { action, createOptimisticStore, refresh } from "solid-js";
import { detachedRoot } from "../lib/reactive-root";
import { onRemoteChange } from "../lib/bus";
import { getDb } from "../db/client";
import { onWriteCommitted } from "./sync";

export type Todo = {
  id: string;
  title: string;
  done: boolean;
  created_at: number;
  updated_at: number;
};

type Row = Omit<Todo, "done"> & { done: number };

async function loadTodos(): Promise<Todo[]> {
  const db = await getDb();
  const rows = (await db.all(
    "SELECT id, title, done, created_at, updated_at FROM todos ORDER BY done ASC, created_at DESC",
  )) as Row[];
  return rows.map((r) => ({ ...r, done: !!r.done }));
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
    const todo: Todo = { id: crypto.randomUUID(), title: text, done: false, created_at: now, updated_at: now };

    setTodos((draft) => {
      draft.unshift(todo);
    });

    const db = yield getDb();
    yield db.run(
      "INSERT INTO todos (id, title, done, created_at, updated_at) VALUES (?, ?, ?, ?, ?)",
      todo.id,
      todo.title,
      0,
      now,
      now,
    );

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
        todo.updated_at = now;
        nextDone = todo.done;
      }
    });

    const db = yield getDb();
    yield db.run("UPDATE todos SET done = ?, updated_at = ? WHERE id = ?", nextDone ? 1 : 0, now, id);

    refresh(todos);
    onWriteCommitted();
  });

  const deleteTodo = action(function* (id: string) {
    setTodos((draft) => {
      const i = draft.findIndex((t) => t.id === id);
      if (i >= 0) draft.splice(i, 1);
    });

    const db = yield getDb();
    yield db.run("DELETE FROM todos WHERE id = ?", id);

    refresh(todos);
    onWriteCommitted();
  });

  const clearCompleted = action(function* () {
    setTodos((draft) => {
      for (let i = draft.length - 1; i >= 0; i--) if (draft[i].done) draft.splice(i, 1);
    });

    const db = yield getDb();
    yield db.run("DELETE FROM todos WHERE done = 1");

    refresh(todos);
    onWriteCommitted();
  });

  // A pull applied remote rows straight into the local DB — re-read so the UI
  // reflects another device's edits.
  onRemoteChange(() => refresh(todos));

  return { todos, addTodo, toggleTodo, deleteTodo, clearCompleted };
}

export const todosStore = detachedRoot(build);
