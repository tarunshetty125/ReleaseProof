/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_DEMO_TARGET_BASE_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
