import { ArrowRight02Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { Link } from '@tanstack/react-router'

import { GlassButton } from '@/components/liquid-glass'
import { FairyLights } from '@/components/site/fairy-lights'
import { Glow } from '@/components/site/glow'
import { Sprig } from '@/components/site/sprig'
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
    <section aria-labelledby="closing" className="relative isolate mx-4 mt-20 overflow-clip rounded-[2rem] bg-french px-6 pt-24 pb-10 text-center">
      <FairyLights className="top-0 -left-4 h-24 w-[calc(100%+2rem)]" sag={0.6} count={13} wire="rgb(251 248 241 / 0.45)" leaves={GREENS_ON_BLUE} />
      <Glow light="warm" strength={0.26} className="-top-20 left-1/2 -z-10 size-[24rem] -translate-x-1/2" />
      <Sprig className="-right-10 -bottom-8 -z-10 h-36 w-32 opacity-80" {...GREENS_ON_BLUE} />

      <h2 id="closing" className="reveal font-serif text-[3.1rem] leading-none text-ivory">
        Will you <em className="text-glow">join us?</em>
      </h2>
      <div className="mt-8">
        <GlassButton asChild size="lg" material="tinted" className="w-full bg-ivory text-french" icon={<HugeiconsIcon icon={ArrowRight02Icon} />}>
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
        <p className="mt-5 text-eyebrow text-ivory uppercase">{hashtag}</p>
      </footer>
    </section>
  )
}
