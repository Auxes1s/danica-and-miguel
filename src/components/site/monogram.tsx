import { useEffect, useLayoutEffect, useRef, useState } from 'react'

import { GlassButton } from '@/components/liquid-glass'
import { followGlass } from '@/components/liquid-glass/glass-layer'

/**
 * Two drops, one body. The couple's initials arrive as two droplets of glass, apart, and drift
 * together until they melt into one: the kit's glass melts two buttons into one body once they
 * are under 6 px apart, as two drops of water do. `followGlass` lets the glass follow them
 * frame by frame while they move. A held drop still follows the finger a little way.
 *
 * Decorative: hidden from screen readers and out of the tab order; the names are on the page.
 */
export function Monogram({ first, second, delay = 900 }: { first: string; second: string; delay?: number }) {
  const box = useRef<HTMLDivElement>(null)
  const [together, setTogether] = useState(false)

  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return setTogether(true)
    const id = setTimeout(() => setTogether(true), delay)
    return () => clearTimeout(id)
  }, [delay])

  // The glass measures its place on its own frame: tell it the drops are moving.
  useLayoutEffect(() => {
    if (together && box.current) followGlass(box.current)
  }, [together])

  // 48 px drops whose centres end 46 px apart: their sides overlap by 2 px, one body.
  const drop = `absolute top-0 left-1/2 -ml-6 w-12 !px-0 font-serif !text-[1.55rem] font-normal transition-transform duration-[1800ms] ease-[cubic-bezier(0.65,0,0.35,1)] motion-reduce:transition-none`
  return (
    <div ref={box} aria-hidden className="enter relative h-12 w-40 [--after:200ms]">
      <GlassButton size="lg" tint={0.18} tabIndex={-1} className={`${drop} ${together ? '-translate-x-[23px]' : '-translate-x-[64px]'}`}>
        {first.charAt(0)}
      </GlassButton>
      <GlassButton size="lg" tint={0.18} tabIndex={-1} className={`${drop} ${together ? 'translate-x-[23px]' : 'translate-x-[64px]'}`}>
        {second.charAt(0)}
      </GlassButton>
    </div>
  )
}
