/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** core-api 주소 (예: http://localhost:3000) */
  readonly VITE_API_BASE_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
