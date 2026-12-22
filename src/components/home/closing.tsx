import { ArrowRight02Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { Link } from '@tanstack/react-router'

import { GlassButton } from '@/components/liquid-glass'
import { Garland } from '@/components/site/fairy-lights'
import { Glow } from '@/components/site/glow'
import { wedding } from '@/content/wedding'
import { formatLongDate } from '@/lib/format'
import { GREENS_ON_BLUE } from '@/lib/palette'

/**
 * The warm close: back under the lights, the question, the RSVP again, and the couple's names
 * signed at the foot. The reveal is on the words only: the button is glass. (`overflow-clip`, not
 * hidden, so the reveal watches the page's scroll.)
 */
export function Closing() {
  const { first, second, hashtag } = wedding.couple
  return (
    <section
      aria-labelledby="closing"
      className="relative isolate panel mt-20 overflow-clip rounded-[2rem] bg-french px-6 pt-24 pb-10 text-center [--focus:var(--color-ivory)] md:mt-28 md:mb-8 md:pt-36 md:pb-14"
    >
      <Garland more={['hidden md:block']} flowers vine="right" className="top-0 -left-4 h-24 w-[calc(100%+2rem)]" sag={0.6} count={13} wire="rgb(251 248 241 / 0.45)" leaves={GREENS_ON_BLUE} />
      <Glow light="warm" strength={0.26} className="-top-20 left-1/2 -z-10 size-[24rem] -translate-x-1/2 md:w-[52rem]" />

      <h2 id="closing" className="reveal font-serif text-[3.1rem] leading-none md:text-display text-ivory">
        Will you <em className="text-glow">join us?</em>
      </h2>
      <div className="mt-8">
        <GlassButton asChild size="lg" material="tinted" className="w-full bg-ivory md:w-72 text-french" icon={<HugeiconsIcon icon={ArrowRight02Icon} />}>
          <Link to="/rsvp" viewTransition>
            Reply now
          </Link>
        </GlassButton>
      </div>
      <p className="mt-3 text-sm text-ivory">Kindly reply by {formatLongDate(wedding.rsvp.deadline)}</p>

      <footer className="mt-14 flex flex-col items-center">
        <p className="font-serif text-2xl text-glow italic">With love,</p>
        <p className="mt-1 font-serif text-[2.5rem] leading-none text-ivory">
          {first} &amp; {second}
        </p>
        <p className="mt-5 max-w-full text-eyebrow text-ivory uppercase">{hashtag}</p>
      </footer>
    </section>
  )
}
