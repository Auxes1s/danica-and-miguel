import { wedding } from '@/content/wedding'

import { LIMITS, type Party, type Reply } from './types'

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const meals = () => new Set((wedding.rsvp.meals ?? []).map((m) => m.value))
const dietary = () => new Set(wedding.rsvp.dietary.map((d) => d.value))

/**
 * The reply's problem in words a guest can act on, or null when it can be sent. The database
 * runs the same checks (supabase/migrations); keep the two in step.
 */
export function replyProblem(party: Party, reply: Reply): string | null {
  const ids = new Set(party.guests.map((g) => g.id))
  if (reply.guests.length !== party.guests.length || !reply.guests.every((g) => ids.has(g.guestId))) return 'Answer for everyone on the invitation.'
  if (new Set(reply.guests.map((g) => g.guestId)).size !== reply.guests.length) return 'Answer once for each guest.'
  const anyone = reply.guests.some((g) => g.attending)
  const mealSet = meals()
  const dietSet = dietary()
  for (const g of reply.guests) {
    const name = party.guests.find((p) => p.id === g.guestId)?.name ?? 'a guest'
    if (g.attending && wedding.rsvp.meals && !g.meal) return `Choose a meal for ${name}.`
    if (g.meal !== null && !mealSet.has(g.meal)) return `Choose a meal for ${name}.`
    if (!g.dietary.every((d) => dietSet.has(d))) return 'Choose dietary needs from the list.'
    if (g.dietaryNote.length > LIMITS.dietaryNote) return `Keep the note for ${name} under ${LIMITS.dietaryNote} characters.`
  }
  if (reply.plusOne) {
    if (!party.plusOneAllowed || !anyone) return 'This invitation does not include a guest.'
    const name = reply.plusOne.name.trim()
    if (!name || name.length > LIMITS.plusOneName) return 'Add your guest’s name.'
    if (wedding.rsvp.meals && !reply.plusOne.meal) return `Choose a meal for ${name}.`
    if (reply.plusOne.meal !== null && !mealSet.has(reply.plusOne.meal)) return `Choose a meal for ${name}.`
    if (!reply.plusOne.dietary.every((d) => dietSet.has(d))) return 'Choose dietary needs from the list.'
  }
  if (reply.song.length > LIMITS.song) return `Keep the song under ${LIMITS.song} characters.`
  if (reply.message.length > LIMITS.message) return `Keep the message under ${LIMITS.message} characters.`
  if (reply.email && (reply.email.length > LIMITS.email || !EMAIL.test(reply.email))) return 'Check the email address.'
  return null
}

/** True once the deadline for replies has passed. */
export const rsvpClosed = (now = Date.now()) => now > Date.parse(wedding.rsvp.deadline)
