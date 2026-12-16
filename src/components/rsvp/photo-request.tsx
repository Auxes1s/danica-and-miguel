import { ArrowUpRight01Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'

import { GlassButton, GlassCard } from '@/components/liquid-glass'
import { WildflowerSprig } from '@/components/site/wildflower-sprig'
import { wedding } from '@/content/wedding'

/** Two little botanical prints in the same ivory frames as the home page's photo strip. */
function BotanicalPrints() {
  return (
    <div aria-hidden className="pointer-events-none relative h-22 w-24 shrink-0">
      <div className="absolute top-1 left-1 h-17 w-14 -rotate-12 overflow-hidden border-4 border-b-10 border-ivory bg-linear-to-br from-champagne to-sage shadow-md">
        <WildflowerSprig width={38} className="-bottom-5 left-0" />
      </div>
      <div className="absolute top-3 right-1 h-18 w-15 rotate-9 overflow-hidden border-4 border-b-10 border-ivory bg-linear-to-br from-sky via-french to-french-deep shadow-lg">
        <WildflowerSprig width={44} className="-bottom-8 right-0" />
      </div>
    </div>
  )
}

export function PhotoRequest() {
  const { photoRequestUrl } = wedding.rsvp
  if (!photoRequestUrl) return null

  return (
    <section aria-labelledby="rsvp-photos" className="relative isolate overflow-hidden rounded-[1.75rem] bg-linear-to-br from-french-deep via-french to-mist p-3">
      <WildflowerSprig width={112} className="right-0 -bottom-6 -z-10" />
      <div className="flex items-center justify-between gap-2 px-3 pt-1 pb-3">
        <h2 id="rsvp-photos" className="font-serif text-[2.35rem] leading-[0.98] text-ivory">
          A photo of us <em className="block text-champagne">together</em>
        </h2>
        <BotanicalPrints />
      </div>
      <GlassCard tint={0.72} className="relative rounded-[1.15rem] p-4">
        <p className="text-[0.9375rem] leading-relaxed text-ink">
          Have a favourite photo of you with {wedding.couple.first}, {wedding.couple.second}, or both of us? We’d love a copy for our private album.
        </p>
        <GlassButton asChild size="lg" material="tinted" className="mt-4 max-w-full bg-french-deep text-ivory max-[22rem]:px-3" icon={<HugeiconsIcon icon={ArrowUpRight01Icon} />}>
          <a href={photoRequestUrl} target="_blank" rel="noopener noreferrer">
            Send photos on Dropbox<span className="sr-only"> (opens in a new tab)</span>
          </a>
        </GlassButton>
        <p className="mt-2 text-sm text-ink-soft">Use your RSVP name so we know who sent it.</p>
      </GlassCard>
    </section>
  )
}
