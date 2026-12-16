/**
 * The photo line: guests hang a photo of themselves with Danica, Miguel or both, as a step of the
 * RSVP. Shared by the form and both backends (demo and Supabase). The database
 * (supabase/migrations) checks every upload again: who may send one, how many, and what kind.
 */

/** The kinds of file the line takes. A photo the browser can read always goes up as a `jpg`. */
export type PhotoExt = 'jpg' | 'png' | 'webp' | 'heic' | 'heif'

export const PHOTO_MIME: Record<PhotoExt, string> = {
  jpg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  heic: 'image/heic',
  heif: 'image/heif',
}

/** Limits, the same as the database's. `original`: the largest file sent as it is (one the browser can't read). */
export const PHOTO_LIMITS = { caption: 60, perInvitation: 3, original: 12 * 1024 * 1024 } as const

/** What goes up: the photo, its small framed copy for the print (none for a file the browser can't read), and what the guest said about it. */
export type PhotoUpload = {
  photo: Blob
  ext: PhotoExt
  thumb: Blob | null
  caption: string
  /** Which of `wedding.rsvp.photoPrompts` was showing, or null. */
  prompt: string | null
  /** The guest is glad for it to hang on the home page too (the couple still chooses which do). */
  share: boolean
}

/** A photo this device hung, as it remembers it. `thumb`: the framed print as a data URL, or '' when it couldn't be read here. */
export type HungPhoto = { id: string; caption: string; share: boolean; at: string; thumb: string }

/** A guest's print the couple chose for the home page. `src`: an object URL; revoke it when done. */
export type WallPhoto = { id: string; caption: string; src: string }

export type PhotoErrorReason = 'not-found' | 'throttled' | 'full' | 'invalid' | 'missing' | 'network' | 'too-large' | 'unreadable' | 'unknown'

export class PhotoError extends Error {
  readonly reason: PhotoErrorReason
  constructor(reason: PhotoErrorReason, message: string) {
    super(message)
    this.name = 'PhotoError'
    this.reason = reason
  }
}

/** Where photos go. `demo` keeps them on this device; `supabase` in the couple's private storage. */
export interface PhotosBackend {
  readonly kind: 'demo' | 'supabase'
  /** Hangs one photo for this invitation. `onProgress` hears how much has gone up, 0 to 1. */
  hang(code: string, upload: PhotoUpload, onProgress: (done: number) => void): Promise<{ id: string; at: string }>
  /** The guests' prints the couple chose for the home page, newest first. */
  wall(): Promise<WallPhoto[]>
}
