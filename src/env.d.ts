/// <reference types="vite/client" />
/// <reference types="unocss/vite" />

interface ImportMetaEnv {
  readonly VITE_TURSO_URL?: string;
  readonly VITE_TURSO_AUTH_TOKEN?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
