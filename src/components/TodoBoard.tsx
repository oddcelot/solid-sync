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
    <form class="flex gap-2 mb-4" onSubmit={submit}>
      <input
        class="field flex-1"
        type="text"
        placeholder="Add a task — saved locally, synced when online"
        value={text()}
        onInput={(e) => setText(e.currentTarget.value)}
        autofocus
      />
      <button class="btn btn-primary" type="submit">
        <span class="i-ph-plus" />
        Add
      </button>
    </form>
  );
}

function Row(props: { todo: Todo }) {
  return (
    <li class="flex items-center justify-between gap-2 px-[0.65rem] py-[0.55rem] border border-default rounded-[0.55rem] bg-panel-2">
      <label class="flex items-center gap-[0.6rem] cursor-pointer flex-1 min-w-0">
        <input
          type="checkbox"
          class="[accent-color:#3fb950] w-[1.05rem] h-[1.05rem]"
          checked={props.todo.done}
          onChange={() => void todosStore.toggleTodo(props.todo.id)}
        />
        <span
          class={[
            "overflow-hidden text-ellipsis whitespace-nowrap",
            props.todo.done && "text-muted line-through",
          ]}
        >
          {props.todo.title}
        </span>
      </label>
      <button
        class="btn btn-ghost btn-danger"
        type="button"
        title="Delete"
        onClick={() => void todosStore.deleteTodo(props.todo.id)}
      >
        <span class="i-ph-trash" />
      </button>
    </li>
  );
}

export default function TodoBoard() {
  const remaining = () => todosStore.todos.filter((t) => !t.done).length;
  const completed = () => todosStore.todos.filter((t) => t.done).length;

  return (
    <section class="card p-[1.1rem]">
      <Composer />

      <Show
        when={todosStore.todos.length > 0}
        fallback={
          <p class="text-muted text-[0.9rem] text-center py-6">
            No tasks yet. Add one — it persists across reloads, no server needed.
          </p>
        }
      >
        <ul class="list-none m-0 p-0 flex flex-col gap-[0.35rem]">
          <For each={todosStore.todos}>{(todo) => <Row todo={todo} />}</For>
        </ul>

        <footer class="flex items-center justify-between mt-4 pt-3 border-t border-default text-muted text-[0.8rem]">
          <span>
            {remaining()} left · {completed()} done
          </span>
          <Show when={completed() > 0}>
            <button class="btn btn-ghost" type="button" onClick={() => void todosStore.clearCompleted()}>
              Clear completed
            </button>
          </Show>
        </footer>
      </Show>
    </section>
  );
}
