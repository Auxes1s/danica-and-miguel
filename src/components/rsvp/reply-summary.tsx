import { wedding } from '@/content/wedding'
import type { Party, Reply } from '@/lib/rsvp'

const mealLabel = (value: string | null) => wedding.rsvp.meals?.find((m) => m.value === value)?.label
const dietLabels = (values: string[]) => values.map((v) => wedding.rsvp.dietary.find((d) => d.value === v)?.label ?? v)

/** The reply in plain words: who is coming, what they eat, and the rest. */
export function ReplySummary({ party, reply }: { party: Party; reply: Reply }) {
  return (
    <dl className="divide-y divide-ivory/10 rounded-3xl bg-night-2/80 px-5">
      {reply.guests.map((g) => {
        const guest = party.guests.find((p) => p.id === g.guestId)
        const needs = [...dietLabels(g.dietary), g.dietaryNote].filter(Boolean).join(', ')
        return (
          <div key={g.guestId} className="py-4">
            <dt className="font-serif text-xl text-ivory">{guest?.name}</dt>
            <dd className="mt-0.5 text-ivory-soft">
              {g.attending ? <span className="font-medium text-champagne">Joyfully accepts</span> : <span>Regretfully declines</span>}
              {g.attending && mealLabel(g.meal) && <> · {mealLabel(g.meal)}</>}
              {g.attending && needs && <span className="block text-sm">{needs}</span>}
            </dd>
          </div>
        )
      })}
      {reply.plusOne && (
        <div className="py-4">
          <dt className="font-serif text-xl text-ivory">{reply.plusOne.name}</dt>
          <dd className="mt-0.5 text-ivory-soft">
            Guest{mealLabel(reply.plusOne.meal) && <> · {mealLabel(reply.plusOne.meal)}</>}
          </dd>
        </div>
      )}
      {reply.song && (
        <div className="py-4">
          <dt className="text-sm text-ivory-soft">Song request</dt>
          <dd className="mt-0.5 text-ivory">{reply.song}</dd>
        </div>
      )}
      {reply.message && (
        <div className="py-4">
          <dt className="text-sm text-ivory-soft">Your note</dt>
          <dd className="mt-0.5 whitespace-pre-line text-ivory">{reply.message}</dd>
        </div>
      )}
      {reply.email && (
        <div className="py-4">
          <dt className="text-sm text-ivory-soft">Updates to</dt>
          <dd className="mt-0.5 text-ivory">{reply.email}</dd>
        </div>
      )}
    </dl>
  )
}
