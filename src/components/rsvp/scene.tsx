import { FairyLights } from '@/components/site/fairy-lights'
import { Glow } from '@/components/site/glow'
import { WildflowerSprig } from '@/components/site/wildflower-sprig'

/**
 * Fairy lights, wildflowers and soft pools of light behind the RSVP controls.
 */
export function RsvpScene() {
  return (
    <div aria-hidden className="absolute inset-0 -z-10 overflow-hidden">
      <Glow light="sky" strength={0.55} className="-top-40 -right-40 size-[30rem]" />
      <Glow light="warm" strength={0.45} className="top-60 -left-44 size-[26rem]" />
      <Glow light="sage" strength={0.45} className="top-[36rem] -right-40 size-[28rem]" />
      <FairyLights hanging className="-top-1 -left-4 h-20 w-[calc(100%+2rem)]" sag={0.45} count={15} />
      <WildflowerSprig width={96} className="-left-8 top-[25rem] opacity-50" />
    </div>
  )
}
