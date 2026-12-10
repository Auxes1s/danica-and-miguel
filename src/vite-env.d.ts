/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** https://<project>.supabase.co — public. Unset: the RSVP runs on the on-device demo. */
  readonly VITE_SUPABASE_URL?: string
  /** The project's publishable (or legacy anon) key — public by design. Never the secret/service key. */
  readonly VITE_SUPABASE_PUBLISHABLE_KEY?: string
  /** The site's public address, for the calendar file and share links. */
  readonly VITE_SITE_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
