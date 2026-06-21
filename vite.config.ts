import { defineConfig } from "vite";
import solid from "vite-plugin-solid";
import UnoCSS from "unocss/vite";

// Turso's WASM build (@tursodatabase/sync-wasm) is compiled to
// wasm32-wasip1-threads and spawns a worker that uses SharedArrayBuffer.
// That requires the page to be cross-origin isolated, which means the dev
// server (and any host serving the production build) must send COOP/COEP.
const crossOriginIsolation = {
  "Cross-Origin-Opener-Policy": "same-origin",
  "Cross-Origin-Embedder-Policy": "require-corp",
};

export default defineConfig({
  plugins: [UnoCSS(), solid()],
  server: { headers: crossOriginIsolation },
  preview: { headers: crossOriginIsolation },
  worker: { format: "es" },
  // The package ships its own worker + inlined wasm; pre-bundling mangles
  // the worker resolution, so let Vite serve it as-is.
  optimizeDeps: { exclude: ["@tursodatabase/sync-wasm"] },
});
