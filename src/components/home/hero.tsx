import { ArrowRight02Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { Link } from '@tanstack/react-router'
import { useEffect, useState, type CSSProperties } from 'react'

import { GlassButton } from '@/components/liquid-glass'
import { followGlass } from '@/components/liquid-glass/glass-layer'
import { FairyLights } from '@/components/site/fairy-lights'
import { SiteMenu } from '@/components/site/site-menu'
import { Glow } from '@/components/site/glow'
import { Letters } from '@/components/site/letters'
import { wedding } from '@/content/wedding'
import { formatLongDate, formatShortDate } from '@/lib/format'
import { GREENS_ON_BLUE } from '@/lib/palette'

import { DaysToGo } from './days-to-go'

/** Whether the hero's entrance has played in this visit (a page load). */
let played = false

/**
 * The first screen: French Blue at dusk, and a garland of greenery hung with fairy lights across
 * the top. The page opens with the lights coming on, one after another along the wire, and the
 * light of them coming up behind; then the names arrive out of a soft blur, Danica first. The
 * days left sit far behind, faint. Everything that matters stays within the first screen:
 * the hero runs under Safari's toolbar (`lvh`), its content stops short of it (`svh`).
 *
 * The entrance plays once a visit: back on Home later in the same visit, the lights are on and
 * the names known, so it all comes up at once (`data-again`, styles.css). The RSVP button
 * arrives a little over a second in.
 */
export function Hero() {
  const { first, second } = wedding.couple
  // Read once, as the hero mounts: false on the page's first load (and in the prerender), true
  // when Home is opened again without reloading.
  const [again] = useState(() => played)
  useEffect(() => {
    played = true
  }, [])
  return (
    <section
      aria-labelledby="names"
      data-again={again ? '' : undefined}
      className="pt-safe relative isolate flex min-h-[calc(100lvh+2.5rem)] flex-col overflow-hidden bg-linear-to-b from-french via-[#0a5f9e] to-french px-6 pb-[calc(100lvh_-_100svh_+_4rem)]"
    >
      {/* The light of the garland coming up: a wide, low pool kept above the eyebrow (small text reads on pure French Blue). */}
      <Glow light="warm" strength={0.36} className="light-up top-10 left-1/2 -z-10 h-56 w-[38rem] -translate-x-1/2 [--after:200ms]" />
      {/* Two strands, for depth: a far one, fainter and shallower, and the garland in front. */}
      <FairyLights on={300} step={42} count={13} sag={0.42} wire="rgb(251 248 241 / 0.3)" className="-top-2 left-[-10%] h-[7.5rem] w-[120%] opacity-50" />
      <FairyLights on={150} step={33} leaves={GREENS_ON_BLUE} count={17} sag={0.86} wire="rgb(251 248 241 / 0.45)" className="-top-1 -left-4 h-28 w-[calc(100%+2rem)]" />

      {/* The top is the garland's: the eyebrow starts below it (the menu is in the last row, beside RSVP). */}
      <p className="enter mt-[calc(3rem+clamp(1.5rem,7svh,3.75rem))] text-center text-eyebrow font-medium text-ivory uppercase [--after:400ms]">Join us for the wedding of</p>
      <h1 id="names" className="mt-4 text-center font-serif leading-[0.86] tracking-[-0.015em] text-ivory" style={{ fontSize: 'clamp(4rem, min(24vw, 11svh), 8.5rem)' }}>
        <Letters text={first} delay={450} step={42} className="block" />
        <span className="sr-only"> and </span>
        <span aria-hidden className="letter block py-1 text-[0.5em] leading-none text-glow italic" style={{ '--d': '700ms' } as CSSProperties}>
          &amp;
        </span>
        <Letters text={second} delay={750} step={42} className="block" />
      </h1>

      <div className="mt-7 flex flex-col items-center gap-3 text-center">
        <span aria-hidden className="draw h-px w-24 bg-ivory/60 [--after:1000ms]" />
        <p className="enter text-lead text-ivory [--after:1050ms]">{formatLongDate(wedding.startsAt)}</p>
        <p className="enter -mt-2 text-ivory [--after:1100ms]">{wedding.city}</p>
      </div>

      {/* The days left, faint, in the room between the date and the RSVP (held from the first paint). */}
      <DaysToGo className="min-h-[clamp(5rem,16svh,9rem)] flex-1" />

      {/* The glass buttons rise in: let the glass follow them while they move. The menu sits beside
          RSVP, in thumb reach and clear of the lights, and its list swells upwards. */}
      <div className="flex flex-col gap-3" onAnimationStart={(e) => followGlass(e.currentTarget)}>
        <div className="flex gap-3">
          <GlassButton asChild size="lg" material="tinted" className="enter flex-1 bg-ivory text-french [--after:1150ms]" icon={<HugeiconsIcon icon={ArrowRight02Icon} />}>
            <Link to="/rsvp" viewTransition>
              RSVP
            </Link>
          </GlassButton>
          <SiteMenu on="blue" size="lg" side="top" className="enter [--after:1200ms]" />
        </div>
        <p className="enter text-center text-sm text-ivory [--after:1250ms]">Kindly reply by {formatShortDate(wedding.rsvp.deadline)}</p>
      </div>
    </section>
  )
}
