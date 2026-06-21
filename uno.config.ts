import { defineConfig } from "unocss";
import presetMini from "@unocss/preset-mini";
import presetIcons from "@unocss/preset-icons";

// Dark palette lifted from the old hand-written index.css. Exposing it through
// the theme means utilities like `bg-panel`, `text-muted`, `border-default`
// resolve to these tokens — no CSS variables needed.
const colors = {
  bg: "#0e1116",
  panel: {
    DEFAULT: "#171b22",
    2: "#1e242d",
  },
  default: "#2a313b", // borders
  text: "#e6edf3",
  muted: "#8b96a5",
  accent: "#3fb950", // success / synced
  info: "#2f81f7", // primary / syncing
  warn: "#d29922",
  danger: "#f85149",
};

export default defineConfig({
  presets: [
    presetMini(),
    presetIcons({
      // Phosphor icons (@iconify-json/ph) — monochrome glyphs inherit
      // currentColor via mask mode, so `text-*` tints them.
      scale: 1.2,
      extraProperties: { display: "inline-block", "vertical-align": "middle" },
    }),
  ],

  theme: { colors },

  // Reused multi-property pieces. Layout stays inline as utilities in the JSX;
  // only the genuinely repeated components live here.
  shortcuts: {
    card: "bg-panel border border-default rounded-[0.9rem]",

    btn: "inline-flex items-center gap-1.5 text-[0.85rem] leading-none px-[0.8rem] py-[0.4rem] rounded-lg border border-default bg-panel-2 text-text cursor-pointer transition duration-150 hover:enabled:border-muted disabled:opacity-40 disabled:cursor-not-allowed",
    "btn-primary": "bg-info border-info text-white hover:enabled:border-info",
    "btn-ghost": "bg-transparent",
    "btn-danger": "hover:enabled:border-danger hover:enabled:text-danger",

    field:
      "w-full text-[0.9rem] px-[0.7rem] py-[0.55rem] rounded-lg border border-default bg-bg text-text outline-none focus:border-info",

    badge:
      "inline-flex items-center text-[0.72rem] font-semibold px-[0.55rem] py-[0.2rem] rounded-full border border-default text-muted",

    stat: "bg-panel-2 border border-default rounded-[0.55rem] px-[0.6rem] py-[0.5rem]",
  },

  // Global base styles that aren't expressible as utilities on elements.
  preflights: [
    {
      getCSS: () => `
        :root {
          font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
          color-scheme: dark;
        }
        * { box-sizing: border-box; }
        body {
          margin: 0;
          min-height: 100vh;
          background: ${colors.bg};
          color: ${colors.text};
        }
        button, input, select, textarea { font: inherit; }
      `,
    },
  ],
});
