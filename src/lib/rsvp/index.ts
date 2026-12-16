import { demoBackend } from './demo'
import { supabaseBackend } from './supabase'
import type { RsvpBackend } from './types'

export * from './types'
export { replyProblem, rsvpClosed } from './validate'

let backend: RsvpBackend | undefined

/**
 * The backend this build talks to: the couple's Supabase project when the build is given
 * VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY (both public by design), otherwise the
 * demo, which keeps replies on the guest's own device and says so on the page.
 */
export function rsvpBackend(): RsvpBackend {
  if (backend) return backend
  const url = import.meta.env.VITE_SUPABASE_URL
  const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
  backend = url && key ? supabaseBackend(url, key) : demoBackend()
  return backend
}

/** The last code this device used, so a returning guest lands on their own invitation. */
const CODE_KEY = 'md:rsvp-code'
export const rememberedCode = () => {
  try {
    return localStorage.getItem(CODE_KEY) ?? ''
  } catch {
    return ''
  }
}
export const rememberCode = (code: string) => {
  try {
    localStorage.setItem(CODE_KEY, code)
  } catch {
    // Not remembered: the guest types it again next time.
  }
}

/**
 * Invitations whose guests tapped "Sent" after sending photos through the Dropbox request, on
 * this device. The site never learns whether an upload landed: this only remembers the tap.
 */
const PHOTOS_KEY = 'md:photos-sent'
const sentCodes = (): string[] => {
  try {
    const codes: unknown = JSON.parse(localStorage.getItem(PHOTOS_KEY) ?? '[]')
    return Array.isArray(codes) ? codes.filter((c): c is string => typeof c === 'string') : []
  } catch {
    return []
  }
}
export const photosSent = (code: string) => sentCodes().includes(code)
export const rememberPhotosSent = (code: string) => {
  try {
    if (!photosSent(code)) localStorage.setItem(PHOTOS_KEY, JSON.stringify([...sentCodes(), code]))
  } catch {
    // Not remembered: the print is empty again next visit.
  }
}
