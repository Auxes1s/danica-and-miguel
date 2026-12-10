import { updates } from '@/content/updates'

// Which updates a returning guest hasn't seen: remembered on their device only (localStorage).
// Read these after mount, never during the server render.

const KEY = 'md:updates-seen-at'
/** On a first visit, posts from the last week count as new. */
const FIRST_VISIT_WINDOW = 7 * 24 * 60 * 60 * 1000

function seenAt(): number | null {
  try {
    const value = localStorage.getItem(KEY)
    return value ? Number(value) : null
  } catch {
    return null
  }
}

/** Ids of the updates published since this device last opened the Updates page. */
export function unseenUpdateIds(now = Date.now()) {
  const since = seenAt() ?? now - FIRST_VISIT_WINDOW
  return new Set(updates.filter((u) => Date.parse(u.publishedAt) > since).map((u) => u.id))
}

/** True once this device has opened the Updates page before. */
export const hasVisitedUpdates = () => seenAt() !== null

export function markUpdatesSeen(now = Date.now()) {
  try {
    localStorage.setItem(KEY, String(now))
  } catch {
    // Private mode or storage full: badges just show again next time.
  }
}
