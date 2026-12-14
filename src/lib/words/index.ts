import { demoBackend } from './demo'
import { supabaseBackend } from './supabase'
import type { WordsBackend } from './types'

export * from './types'
export { MAX_CHARS, normalizeWord, wordProblem } from './validate'
export { myWords, rememberMyWord } from './demo'

let backend: WordsBackend | undefined

/** Supabase when the build is given its URL and publishable key (as for the RSVP), else the demo. */
export function wordsBackend(): WordsBackend {
  if (backend) return backend
  const url = import.meta.env.VITE_SUPABASE_URL
  const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
  backend = url && key ? supabaseBackend(url, key) : demoBackend()
  return backend
}
