import { FairyLights } from '@/components/site/fairy-lights'
import { Glow } from '@/components/site/glow'
import { Sprig } from '@/components/site/sprig'

/**
 * The RSVP's backdrop: a string of fairy lights, greenery and soft pools of light that the clear
 * glass of the fields, the select and the slide can bend. Gradients and inline SVG, never
 * filters: the glass sees colour, gradients, text and SVG.
 */
export function RsvpScene() {
  return (
    <div aria-hidden className="absolute inset-0 -z-10 overflow-hidden">
      <Glow light="sky" strength={0.55} className="-top-40 -right-40 size-[30rem]" />
      <Glow light="warm" strength={0.45} className="top-60 -left-44 size-[26rem]" />
      <Glow light="sage" strength={0.45} className="top-[36rem] -right-40 size-[28rem]" />
      <FairyLights className="-top-1 -left-4 h-20 w-[calc(100%+2rem)]" sag={0.45} count={15} />
      <Sprig className="top-[26rem] -left-8 h-40 w-36 opacity-60" />
    </div>
  )
}
