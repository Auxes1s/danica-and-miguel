import { normalizeCode } from '@/lib/rsvp/types'

import { demoBackend } from './demo'
import { supabaseBackend } from './supabase'
import { PHOTO_LIMITS, type HungPhoto, type PhotosBackend } from './types'

export * from './types'
export { CENTRE, PRINT_ASPECT, closePhoto, coverFit, framePhoto, openPhoto, type Frame, type Picked } from './image'

let backend: PhotosBackend | undefined

/** Supabase when the build is given its URL and publishable key (as for the RSVP), else the demo. */
export function photosBackend(): PhotosBackend {
  if (backend) return backend
  const url = import.meta.env.VITE_SUPABASE_URL
  const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
  backend = url && key ? supabaseBackend(url, key) : demoBackend((code) => hungPhotos(code).length)
  return backend
}

/**
 * The photos this device hung, by invitation code, with the small framed copy of each so the
 * print can be shown again (the site can't read a guest's photo back from the couple's storage).
 * Read it after mount only: the prerendered page knows nothing of the device.
 */
const KEY = 'md:photos'

function load(): Record<string, HungPhoto[]> {
  try {
    const all: unknown = JSON.parse(localStorage.getItem(KEY) ?? '{}')
    return all && typeof all === 'object' && !Array.isArray(all) ? (all as Record<string, HungPhoto[]>) : {}
  } catch {
    return {}
  }
}

const isHung = (p: unknown): p is HungPhoto => !!p && typeof p === 'object' && typeof (p as HungPhoto).id === 'string' && typeof (p as HungPhoto).caption === 'string' && typeof (p as HungPhoto).thumb === 'string'

export function hungPhotos(code: string): HungPhoto[] {
  const list = load()[normalizeCode(code)]
  return Array.isArray(list) ? list.filter(isHung).slice(0, PHOTO_LIMITS.perInvitation) : []
}

export function rememberHung(code: string, photo: HungPhoto) {
  const all = load()
  code = normalizeCode(code)
  const list = [...hungPhotos(code).filter((p) => p.id !== photo.id), photo].slice(-PHOTO_LIMITS.perInvitation)
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...all, [code]: list }))
  } catch {
    // No room for the picture: remember that it was hung, without its print.
    try {
      localStorage.setItem(KEY, JSON.stringify({ ...all, [code]: list.map((p) => (p.id === photo.id ? { ...p, thumb: '' } : p)) }))
    } catch {
      // Not remembered: the print is empty again next visit.
    }
  }
}
