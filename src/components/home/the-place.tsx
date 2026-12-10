import { Link } from '@tanstack/react-router'

import { GlassCard } from '@/components/liquid-glass'
import { FairyLights } from '@/components/site/fairy-lights'
import { Sprig } from '@/components/site/sprig'
import { venueById, wedding } from '@/content/wedding'
import { formatTime } from '@/lib/format'
import { GREENS_ON_BLUE } from '@/lib/palette'

import { Heading } from './heading'

/**
 * The place, as a window: an arch (the shape of a garden doorway) onto dusk, lights strung across
 * it, and a pane of glass with the venue's name that bends them; then the day at a glance.
 *
 * PLACEHOLDER: until there is a photo of the venue, a gradient stands in (warm light into French
 * Blue). Put the photo in public/ and an <img> in place of the gradient; the glass bends it the same.
 * No scroll reveal on the arch: it holds glass.
 */
export function ThePlace() {
  const venue = venueById('ceremony')
  return (
    <section aria-labelledby="the-place" className="px-6 pt-20">
      <Heading id="the-place" eyebrow="The place">
        See you <em className="text-ink">there</em>
      </Heading>

      <figure className="relative isolate mt-10 overflow-hidden rounded-tl-[50%_37.5%] rounded-tr-[50%_37.5%] rounded-b-[2rem]">
        <div aria-hidden className="aspect-[4/5] w-full bg-[radial-gradient(120%_85%_at_30%_18%,#fff4d6_0%,#ffcf7f_14%,#a9cdee_42%,#0072bb_80%,#0b4f86_100%)]" />
        <FairyLights className="top-[13%] -left-2 h-[4.5rem] w-[calc(100%+1rem)]" sag={0.5} count={11} wire="rgb(251 248 241 / 0.5)" />
        <Sprig className="-bottom-3 -left-5 h-36 w-32 opacity-90" {...GREENS_ON_BLUE} />
        <Sprig flip className="-right-5 bottom-16 h-28 w-24 opacity-80" {...GREENS_ON_BLUE} />
        <figcaption className="absolute inset-x-4 bottom-4">
          <GlassCard blur={6} className="rounded-[1.5rem] px-5 py-4 text-center">
            <p className="font-serif text-[1.75rem] leading-tight text-french">{venue?.name}</p>
            <p className="mt-0.5 text-sm text-french-deep">{wedding.city}</p>
          </GlassCard>
        </figcaption>
      </figure>

      <ol aria-label="The day" className="reveal mt-9 grid auto-cols-fr grid-flow-col divide-x divide-sage/40 text-center">
        {wedding.schedule.map((item) => (
          <li key={item.id} className="px-2">
            <time dateTime={item.startsAt} className="block font-serif text-[1.65rem] leading-none text-french">
              {formatTime(item.startsAt)}
            </time>
            <span className="mt-2 block text-sm leading-snug text-ink-soft">{item.title}</span>
          </li>
        ))}
      </ol>

      <div className="mt-6 flex justify-center">
        <Link to="/details" viewTransition className="inline-flex min-h-11 items-center text-sm text-ink-soft underline decoration-sage underline-offset-[6px]">
          Directions, travel and where to stay
        </Link>
      </div>
    </section>
  )
}
