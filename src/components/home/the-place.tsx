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
    <section aria-labelledby="the-place" className="wrap px-6 pt-20 md:grid md:grid-cols-2 md:grid-rows-[1fr_auto_1fr] md:gap-x-12 md:px-0 md:pt-28 lg:gap-x-20">
      <Heading id="the-place" eyebrow="The place" className="md:self-end md:text-left">
        See you <em className="text-ink">there</em>
      </Heading>

      <figure className="relative isolate mt-10 md:col-start-2 md:row-span-3 md:row-start-1 md:mt-0 overflow-hidden rounded-tl-[50%_37.5%] rounded-tr-[50%_37.5%] rounded-b-[2rem]">
        <div aria-hidden className="aspect-[4/5] w-full bg-[radial-gradient(120%_85%_at_30%_18%,#fff4d6_0%,#ffcf7f_14%,#a9cdee_42%,#0072bb_80%,#0b4f86_100%)]" />
        <FairyLights vine="right" className="top-[13%] -left-2 h-[4.5rem] w-[calc(100%+1rem)]" sag={0.5} count={11} wire="rgb(251 248 241 / 0.5)" />
        <Sprig className="-bottom-3 -left-5 h-36 w-32 opacity-90" {...GREENS_ON_BLUE} />
        <figcaption className="absolute inset-x-4 bottom-4">
          <GlassCard blur={6} className="rounded-[1.5rem] px-5 py-4 text-center">
            <p className="font-serif text-[1.75rem] leading-tight text-french">{venue?.name}</p>
            <p className="mt-0.5 text-sm text-french-deep">{wedding.city}</p>
          </GlassCard>
        </figcaption>
      </figure>

      <ol aria-label="The day" className="reveal mt-9 grid grid-cols-[repeat(auto-fit,minmax(min(100%,5rem),1fr))] gap-y-4 divide-x divide-sage/40 text-center md:text-left">
        {wedding.schedule.map((item) => (
          <li key={item.id} className="px-2 md:first:pl-0 lg:px-5">
            <time dateTime={item.startsAt} className="block font-serif text-[1.65rem] leading-none whitespace-nowrap text-french tiny:text-[1.4rem]">
              {formatTime(item.startsAt)}
            </time>
            <span className="mt-2 block text-sm leading-snug text-ink-soft">{item.title}</span>
          </li>
        ))}
      </ol>

      <div className="mt-6 flex justify-center md:justify-start md:self-start">
        <Link to="/details" viewTransition className="inline-flex min-h-11 items-center text-sm text-ink-soft underline decoration-sage underline-offset-[6px]">
          Directions, travel and where to stay
        </Link>
      </div>
    </section>
  )
}
