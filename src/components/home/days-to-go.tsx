import { useEffect, useLayoutEffect, useRef, useState } from 'react'

import { wedding } from '@/content/wedding'
import { daysUntil } from '@/lib/format'

import { CoupleInLights } from './couple-in-lights'

/**
 * The countdown, kept quiet: the couple drawn in fairy lights, and the days left as one small
 * line under them ("204 days to go"), set like the small capitals elsewhere on the site. This is
 * the room they stand in (size and place it with `className`): the two sit in the middle of it,
 * on the page's centre line, and the pair take their size from the room's height: they fill it,
 * from just under the date to just over the buttons, and the ground they stand on runs out to
 * the edges of the screen. `onKiss` is the pair's (see
 * `couple-in-lights.tsx`).
 *
 * The pair are in the prerendered page. The clock is read after mount only, so the prerendered
 * page holds no time and no number; the line keeps its height while it is empty, so nothing moves
 * when the words appear.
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

  let line = ''
  if (shown) {
    const days = daysUntil(wedding.startsAt, now)
    line = now >= Date.parse(wedding.endsAt) ? 'Just married' : days > 0 ? `${days} ${days === 1 ? 'day' : 'days'} to go` : 'Today is the day'
  }
  return (
    <div ref={room} className={`relative ${className}`}>
      {/* The two of them and the line fill the room: a box placed by insets, which are measured off
          the room as it was laid out, so the pair's height can be a share of it (the box's height
          less the line), between a floor and a ceiling. A little air over his head, and under the line. */}
      <div className="absolute inset-x-0 top-[3%] bottom-2.5 flex flex-col items-center justify-center short:flex-col-reverse short:gap-2">
        {/* They rise in just after the buttons under them (their own `--after`, not the words'). */}
        <CoupleInLights onKiss={onKiss} className="enter h-[calc(100%-1.375rem)] max-h-64 min-h-14 shrink-0 wide:max-h-96 [--after:1300ms]" />
        {/* The spacing after the last letter would pull the line off centre: the same again before the first. `--after`, set above, is inherited. */}
        <p className="mt-1.5 h-4 shrink-0 pl-[0.28em] text-eyebrow leading-4 font-medium whitespace-nowrap text-ivory uppercase">{shown && <span className="enter inline-block">{line}</span>}</p>
      </div>
    </div>
  )
}
