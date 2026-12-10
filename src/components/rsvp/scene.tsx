import { Glow } from '@/components/site/glow'

/**
 * The RSVP's backdrop: pools of candlelight the clear glass of the fields, the select and the
 * slide can bend. Gradients, never filters: the glass sees colour, gradients and text.
 */
export function RsvpScene() {
  return (
    <div aria-hidden className="absolute inset-0 -z-10 overflow-hidden">
      <Glow light="rose" strength={0.42} className="-top-44 -right-40 size-[30rem]" />
      <Glow light="ember" strength={0.4} className="top-56 -left-48 size-[26rem]" />
      <Glow light="wine" strength={0.75} className="top-[34rem] -right-44 size-[30rem]" />
    </div>
  )
}
