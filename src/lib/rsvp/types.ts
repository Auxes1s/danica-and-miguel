/**
 * The RSVP model, shared by the form and both backends (demo and Supabase). The database
 * (supabase/migrations) checks every reply again by the same rules: the browser's checks are
 * for the guest's convenience, the database's are the ones that count.
 */

export type Guest = { id: string; name: string }

/** One invitation: everyone it includes, found by the code printed on it. */
export type Party = {
  code: string
  /** How the invitation is addressed, e.g. "The Santos Family". */
  label: string
  guests: Guest[]
  plusOneAllowed: boolean
}

export type GuestReply = {
  guestId: string
  attending: boolean
  /** A meal id from wedding.rsvp.meals; null when not attending or when there is no meal question. */
  meal: string | null
  /** Ids from wedding.rsvp.dietary. */
  dietary: string[]
  dietaryNote: string
}

export type PlusOne = { name: string; meal: string | null; dietary: string[] }

export type Reply = {
  guests: GuestReply[]
  plusOne: PlusOne | null
  song: string
  message: string
  email: string
}

export type SavedReply = Reply & { updatedAt: string }

export type Lookup = { party: Party; reply: SavedReply | null }

export type RsvpErrorReason = 'not-found' | 'throttled' | 'closed' | 'invalid' | 'network' | 'unknown'

export class RsvpError extends Error {
  readonly reason: RsvpErrorReason
  constructor(reason: RsvpErrorReason, message: string) {
    super(message)
    this.name = 'RsvpError'
    this.reason = reason
  }
}

/** Where replies are kept. `demo` keeps them on this device; `supabase` in the couple's database. */
export interface RsvpBackend {
  readonly kind: 'demo' | 'supabase'
  /** The invitation for this code and the reply already sent for it, or null when no invitation has it. */
  lookup(code: string): Promise<Lookup | null>
  /** Saves the reply for this code, replacing an earlier one. Resolves with what was saved. */
  submit(code: string, reply: Reply): Promise<SavedReply>
}

/** Limits, the same as the database's. */
export const LIMITS = { dietaryNote: 200, plusOneName: 80, song: 120, message: 1000, email: 254 } as const

/**
 * Invitation codes: 8 characters from an alphabet with no look-alikes (no I, O, 0 or 1), about
 * 10^12 of them, so a code can't be guessed, and the database stops repeated wrong guesses.
 */
export const CODE_PATTERN = /^[A-HJ-NP-Z2-9]{8}$/

/** What a guest types, as the code it means: capitals, no spaces or dashes. */
export const normalizeCode = (raw: string) => raw.toUpperCase().replace(/[^A-Z0-9]/g, '')
