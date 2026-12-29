/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** core-api 주소 (예: http://localhost:3000) */
  readonly VITE_API_BASE_URL?: string
  /** 고객 웹 주소 — 출석 QR이 가리킨다 (예: http://localhost:8000) */
  readonly VITE_CUSTOMER_WEB_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
