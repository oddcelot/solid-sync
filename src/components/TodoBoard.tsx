import { createSignal, For, Show } from "solid-js";
import { todosStore, type Todo } from "../state/todos";

function Composer() {
  const [text, setText] = createSignal("");

  const submit = (e: Event) => {
    e.preventDefault();
    const value = text();
    if (!value.trim()) return;
    void todosStore.addTodo(value);
    setText("");
  };

  return (
    <form class="composer" onSubmit={submit}>
      <input
        class="composer-input"
        type="text"
        placeholder="Add a task — saved locally, synced when online"
        value={text()}
        onInput={(e) => setText(e.currentTarget.value)}
        autofocus
      />
      <button class="btn primary" type="submit">
        Add
      </button>
    </form>
  );
}

function Row(props: { todo: Todo }) {
  return (
    <li class={["todo", { done: props.todo.done }]}>
      <label class="todo-main">
        <input
          type="checkbox"
          checked={props.todo.done}
          onChange={() => void todosStore.toggleTodo(props.todo.id)}
        />
        <span class="todo-title">{props.todo.title}</span>
      </label>
      <button
        class="btn ghost danger"
        type="button"
        title="Delete"
        onClick={() => void todosStore.deleteTodo(props.todo.id)}
      >
        ✕
      </button>
    </li>
  );
}

export default function TodoBoard() {
  const remaining = () => todosStore.todos.filter((t) => !t.done).length;
  const completed = () => todosStore.todos.filter((t) => t.done).length;

  return (
    <section class="board">
      <Composer />

      <Show
        when={todosStore.todos.length > 0}
        fallback={<p class="empty">No tasks yet. Add one — it persists across reloads, no server needed.</p>}
      >
        <ul class="todo-list">
          <For each={todosStore.todos}>{(todo) => <Row todo={todo} />}</For>
        </ul>

        <footer class="board-footer">
          <span>{remaining()} left · {completed()} done</span>
          <Show when={completed() > 0}>
            <button class="btn ghost" type="button" onClick={() => void todosStore.clearCompleted()}>
              Clear completed
            </button>
          </Show>
        </footer>
      </Show>
    </section>
  );
}
