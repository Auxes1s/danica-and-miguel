import { ArrowRight02Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { Link } from '@tanstack/react-router'
import { useEffect, useState, type CSSProperties } from 'react'

import firefly from '@/assets/ornaments/firefly.svg'
import invitationFlourish from '@/assets/ornaments/invitation-flourish.svg'
import { GlassButton } from '@/components/liquid-glass'
import { followGlass } from '@/components/liquid-glass/glass-layer'
import { Garland } from '@/components/site/fairy-lights'
import { MORE_LIGHTS } from '@/components/site/page-header'
import { SiteMenu } from '@/components/site/site-menu'
import { Glow } from '@/components/site/glow'
import { Letters } from '@/components/site/letters'
import { wedding } from '@/content/wedding'
import { formatLongDate, formatShortDate } from '@/lib/format'
import { GREENS_ON_BLUE } from '@/lib/palette'

import { DaysToGo } from './days-to-go'

// Keep the brightest points out of the names, date, and controls.
const FIREFLIES = [
  [12, 26, 10], [7, 43, 7], [18, 62, 15], [24, 72, 8],
  [86, 20, 8], [89, 39, 12], [80, 52, 8], [86, 68, 15], [76, 73, 7],
] as const

/** Whether the hero's entrance has played in this visit (a page load). */
let played = false

// Match the 2.5rem overlap of the ivory sheet. Change the overscroll colour
// and pause the fireflies when the hero crosses the top of the screen.
function watchHero(hero: HTMLElement | null) {
  if (!hero) return
  const html = document.documentElement
  const visibility = new IntersectionObserver(([entry]) => {
      hero.toggleAttribute('data-lights-paused', !entry.isIntersecting)
      if (entry.isIntersecting) html.dataset.top = 'blue'
      else delete html.dataset.top
  }, { rootMargin: '-40px 0px 0px' })
  visibility.observe(hero)
  return () => {
    visibility.disconnect()
    delete html.dataset.top
  }
}

/**
 * The first screen: French Blue at dusk, and a garland of greenery hung with fairy lights across
 * the top. The page opens with the lights coming on, one after another along the wire, and the
 * light of them coming up behind; then the names arrive out of a soft blur, Danica first. The
 * two of them stand under the date, drawn in fairy lights, on a string of them that runs along
 * the ground to the edges of the screen, with the days left as a quiet line beneath; when they kiss, the light of the garland swells for a moment. Everything that
 * matters stays within the first screen: the hero runs under Safari's toolbar (`lvh`), its content
 * stops short of it (`svh`).
 *
 * On a wide window everything runs to its edges: the garland hangs in swags, the ground goes on
 * to either side, and the names stand on one line (`wide`). On a landscape phone (`short`) the
 * words stand on the left and the couple beside them.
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
  // How many times the pair have kissed in this visit: each one swells the garland's light once.
  const [kisses, setKisses] = useState(0)
  return (
    <section
      ref={watchHero}
      aria-labelledby="names"
      data-again={again ? '' : undefined}
      className="pt-safe relative isolate flex min-h-[calc(100lvh+2.5rem)] flex-col overflow-hidden bg-linear-to-b from-french via-[#0a5f9e] to-french px-6 [--focus:var(--color-ivory)] pb-[calc(100lvh_-_100svh_+_4rem)]"
    >
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        {FIREFLIES.map(([x, y, size], i) => (
          <img
            key={`${x}-${y}`}
            src={firefly}
            alt=""
            width={size}
            height={size}
            className="twinkle-soft absolute opacity-75"
            style={{ left: `${x}%`, top: `${y}%`, '--t': `${2.1 + (i % 5) * 0.37}s`, '--d': `-${i * 0.41}s` } as CSSProperties}
          />
        ))}
      </div>
      <Glow light="warm" strength={0.27} className="light-up -top-12 left-1/2 -z-10 h-64 w-[32rem] md:w-[110vw] -translate-x-1/2 [--after:200ms]" />
      {kisses > 0 && <Glow key={kisses} light="warm" strength={0.3} className="swell -top-12 left-1/2 -z-10 h-64 w-[32rem] md:w-[110vw] -translate-x-1/2" />}
      <Garland
        more={MORE_LIGHTS}
        flowers
        hanging
        on={150}
        step={40}
        leaves={GREENS_ON_BLUE}
        count={15}
        sag={0.76}
        wire="rgb(251 248 241 / 0.38)"
        className="-top-1 -left-[8%] h-28 w-[112%] tiny:h-[4.75rem] short:h-16"
      />

      <div className="mx-auto flex w-full max-w-[30rem] flex-1 flex-col wide:max-w-[80rem] short:grid short:max-w-[60rem] short:grid-cols-[11fr_9fr] short:grid-rows-[auto_auto_auto_auto_1fr] short:gap-x-6">
        {/* The top is the garland's: the eyebrow starts below it (the menu is in the last row, beside RSVP). */}
      <p className="enter mt-[calc(3rem+clamp(1.5rem,7svh,3.75rem))] text-center text-eyebrow font-medium text-ivory uppercase [--after:400ms] wide:text-[0.8125rem] tiny:mt-[4.25rem] short:mt-14">Join us for the wedding of</p>
      <h1 id="names" className="mt-4 text-center font-serif text-[length:clamp(min(4rem,22vw),min(24vw,11svh),8.5rem)] leading-[0.86] tracking-[-0.015em] text-ivory wide:flex wide:items-center wide:justify-center wide:gap-[0.16em] wide:text-[length:min(12vw,19svh,13rem)] short:mt-2 short:flex short:items-center short:justify-center short:gap-[0.16em] short:text-[length:clamp(2.5rem,8vw,4.5rem)]">
          <Letters text={first} delay={450} step={42} className="block" />
          <span className="sr-only"> and </span>
          <span aria-hidden className="letter block py-1 text-[0.5em] leading-none text-glow italic" style={{ '--d': '700ms' } as CSSProperties}>
            &amp;
          </span>
          <Letters text={second} delay={750} step={42} className="block" />
        </h1>

        <div className="mt-[clamp(1rem,calc(5svh-0.75rem),1.75rem)] flex flex-col items-center gap-3 text-center tiny:mt-3 short:mt-3 short:gap-2">
          <span aria-hidden className="draw pointer-events-none relative h-px w-24 [--after:1000ms]">
            <img src={invitationFlourish} alt="" className="absolute inset-x-0 top-1/2 w-full -translate-y-1/2" />
          </span>
          <p className="enter text-lead text-ivory [--after:1050ms] wide:text-xl lg:wide:text-2xl">{formatLongDate(wedding.startsAt)}</p>
          <p className="enter -mt-2 text-ivory [--after:1100ms] lg:wide:text-lg">{wedding.city}</p>
        </div>

        {/* The pair and the days left, in the room between the date and the RSVP (held from the first paint): in the middle of it, on the page's centre line. */}
      <DaysToGo className="min-h-[clamp(6rem,16svh,9rem)] flex-1 tiny:min-h-[6.75rem] short:col-start-2 short:row-span-5 short:row-start-1 short:mt-12 short:min-h-52" onKiss={() => setKisses((n) => n + 1)} />

        {/* The glass buttons rise in: let the glass follow them while they move. The menu sits beside
          RSVP, in thumb reach and clear of the lights, and its list swells upwards. */}
      <div className="flex flex-col gap-3 wide:mx-auto wide:mt-2 wide:w-full wide:max-w-[28rem] relative short:mt-3 short:flex-col-reverse short:justify-end short:gap-2" onAnimationStart={(e) => followGlass(e.currentTarget)}>
          <div className="flex flex-wrap gap-3">
            <GlassButton asChild size="lg" material="tinted" className="enter flex-1 bg-ivory text-french [--after:1150ms]" icon={<HugeiconsIcon icon={ArrowRight02Icon} />}>
              <Link to="/rsvp" viewTransition>
                RSVP
              </Link>
            </GlassButton>
            <SiteMenu on="blue" size="lg" side="top" className="enter [--after:1200ms]" />
          </div>
          <p className="enter text-center text-sm text-ivory [--after:1250ms]">Kindly reply by {formatShortDate(wedding.rsvp.deadline)}</p>
        </div>
      </div>
    </section>
  )
}
