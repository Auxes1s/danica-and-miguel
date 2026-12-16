import { useEffect, useLayoutEffect, useRef, useState } from 'react'

import { wedding } from '@/content/wedding'
import { daysUntil } from '@/lib/format'

import { CakeTopper } from './cake-topper'

/**
 * The countdown, kept quiet: the days left as one small line, split either side of the couple as
 * a cake-topper pair ("205 days", the two of them, "to go"). This is the room they stand in (size
 * and place it with `className`): they stand at the foot of it, in the middle, so on the hero they
 * stand on top of the RSVP button. `onKiss` is the pair's (see `cake-topper.tsx`).
 *
 * The pair are in the prerendered page. The clock is read after mount only, so the prerendered
 * page holds no time and no number; the two halves of the line take equal room whatever they say,
 * so nothing moves when the words appear.
 */
export function DaysToGo({ className = '', onKiss }: { className?: string; onKiss?: () => void }) {
  const room = useRef<HTMLDivElement>(null)
  const [now, setNow] = useState<number | null>(null)
  const shown = now !== null

  useEffect(() => {
    const tick = () => setNow(Date.now())
    tick()
    // The count changes at midnight: a page left open overnight catches up within a minute.
    const id = setInterval(tick, 60_000)
    return () => clearInterval(id)
  }, [])

  // The words arrive about 1.4 s into the hero's entrance, just after the pair, however late the
  // script woke: the entrance's own CSS animations say when it began (on a first load, before the
  // script ran; times only, a scroll-driven animation starts at a scroll position). Not begun yet:
  // it all starts together.
  useLayoutEffect(() => {
    const el = room.current
    if (!shown || !el) return
    const entrance = el.closest('section')?.getAnimations({ subtree: true }) ?? []
    const began = Math.min(...entrance.flatMap((a) => (typeof a.startTime === 'number' ? [a.startTime] : [])))
    el.style.setProperty('--after', `${Number.isFinite(began) ? Math.max(0, began + 1400 - performance.now()) : 1400}ms`)
  }, [shown])

  let before = ''
  let after = ''
  if (shown) {
    const days = daysUntil(wedding.startsAt, now)
    ;[before, after] = now >= Date.parse(wedding.endsAt) ? ['Just', 'married'] : days > 0 ? [`${days} ${days === 1 ? 'day' : 'days'}`, 'to go'] : ['Today is', 'the day']
  }
  // A third of the way up the pair, one half each side: `--after`, set above, is inherited by
  // both; the second follows two steps behind (`--i`).
  const half = 'flex-1 basis-0 pb-7 text-eyebrow font-medium whitespace-nowrap text-ivory uppercase short:pb-5'
  return (
    <div ref={room} className={`flex items-end justify-center gap-3 ${className}`}>
      {shown && (
        <p className="sr-only">
          {before} {after}
        </p>
      )}
      <span aria-hidden className={`${half} text-right`}>
        {shown && <span className="enter inline-block">{before}</span>}
      </span>
      {/* They rise in just after the RSVP button they stand on (their own `--after`, not the words'). */}
      <CakeTopper onKiss={onKiss} className="enter shrink-0 [--after:1300ms]" style={{ height: 'clamp(4.75rem, 13svh, 6.5rem)' }} />
      <span aria-hidden className={`${half} text-left`}>
        {shown && <span className="enter inline-block [--i:2]">{after}</span>}
      </span>
    </div>
  )
}
