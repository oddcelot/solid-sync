import { createSignal, createMemo } from "solid-js";

export default function App() {
  const [count, setCount] = createSignal(0);
  // Derive, don't write back (Solid 2.0: no writes in owned scope).
  const doubled = createMemo(() => count() * 2);

  return (
    <main class="app">
      <h1>solid-sync</h1>
      <p>SolidJS 2.0 (beta) + Vite 8</p>
      <button
        type="button"
        // Writes belong in event handlers, not the component body.
        onClick={() => setCount((c) => c + 1)}
        class={["counter", { active: count() > 0 }]}
      >
        count {count()} · doubled {doubled()}
      </button>
    </main>
  );
}
