import { wedding } from '@/content/wedding'
import type { HungPhoto } from '@/lib/photos'
import type { Party, Reply } from '@/lib/rsvp'

import { Thumb } from './photo-line'

const mealLabel = (value: string | null) => wedding.rsvp.meals?.find((m) => m.value === value)?.label
const dietLabels = (values: string[]) => values.map((v) => wedding.rsvp.dietary.find((d) => d.value === v)?.label ?? v)

/** The reply in plain words: who is coming, what they eat, and the rest. `photos`: the ones hung on the line with it, shown small. */
export function ReplySummary({ party, reply, photos = [] }: { party: Party; reply: Reply; photos?: HungPhoto[] }) {
  return (
    <dl className="divide-y divide-ink/10 rounded-3xl bg-linen/85 px-5 wrap-anywhere">
      {reply.guests.map((g) => {
        const guest = party.guests.find((p) => p.id === g.guestId)
        const needs = [...dietLabels(g.dietary), g.dietaryNote].filter(Boolean).join(', ')
        return (
          <div key={g.guestId} className="py-4">
            <dt className="font-serif text-xl text-ink">{guest?.name}</dt>
            <dd className="mt-0.5 text-ink-soft">
              {g.attending ? <span className="font-medium text-french">Joyfully accepts</span> : <span>Regretfully declines</span>}
              {g.attending && mealLabel(g.meal) && <> · {mealLabel(g.meal)}</>}
              {g.attending && needs && <span className="block text-sm">{needs}</span>}
            </dd>
          </div>
        )
      })}
      {reply.plusOne && (
        <div className="py-4">
          <dt className="font-serif text-xl text-ink">{reply.plusOne.name}</dt>
          <dd className="mt-0.5 text-ink-soft">
            Guest{mealLabel(reply.plusOne.meal) && <> · {mealLabel(reply.plusOne.meal)}</>}
          </dd>
        </div>
      )}
      {reply.song && (
        <div className="py-4">
          <dt className="text-sm text-ink-soft">Song request</dt>
          <dd className="mt-0.5 text-ink">{reply.song}</dd>
        </div>
      )}
      {reply.message && (
        <div className="py-4">
          <dt className="text-sm text-ink-soft">Your note</dt>
          <dd className="mt-0.5 whitespace-pre-line text-ink">{reply.message}</dd>
        </div>
      )}
      {reply.email && (
        <div className="py-4">
          <dt className="text-sm text-ink-soft">Updates to</dt>
          <dd className="mt-0.5 text-ink">{reply.email}</dd>
        </div>
      )}
      {photos.length > 0 && (
        <div className="py-4">
          <dt className="text-sm text-ink-soft">{photos.length > 1 ? 'Your photos' : 'Your photo'}</dt>
          <dd className="mt-2">
            <ul role="list" className="flex flex-col gap-2.5">
              {photos.map((photo) => (
                <li key={photo.id} className="flex items-center gap-3">
                  <Thumb photo={photo} className="h-[3.75rem] w-12 shrink-0" />
                  <span className={photo.caption ? 'font-serif text-xl leading-tight text-ink italic' : 'text-sm text-ink-soft'}>{photo.caption || 'On our line, no caption'}</span>
                </li>
              ))}
            </ul>
          </dd>
        </div>
      )}
    </dl>
  )
}
