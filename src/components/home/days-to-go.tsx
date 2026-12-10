import { useEffect, useLayoutEffect, useRef, useState } from 'react'

import { wedding } from '@/content/wedding'
import { daysUntil } from '@/lib/format'

/**
 * The countdown, kept in the background: the days left as one very large, faint serif numeral,
 * with a quiet line under it. This is the room it sits in (size and place it with `className`):
 * the numeral takes the room's size, on a tall phone or a short one.
 *
 * The clock is read after mount only, so the prerendered page holds no time and no number (just
 * the empty room); the numeral is laid over the room, so nothing moves when it appears. It sinks
 * a little as the first screen scrolls away (`drift`).
 */
export function DaysToGo({ className = '' }: { className?: string }) {
  const room = useRef<HTMLDivElement>(null)
  const words = useRef<HTMLParagraphElement>(null)
  const [now, setNow] = useState<number | null>(null)
  const [size, setSize] = useState(0)
  const shown = now !== null && size > 0

  useEffect(() => {
    const tick = () => setNow(Date.now())
    tick()
    // The count changes at midnight: a page left open overnight catches up within a minute.
    const id = setInterval(tick, 60_000)
    return () => clearInterval(id)
  }, [])

  useEffect(() => {
    const el = room.current
    if (!el) return
    // As wide as two thirds of the room, and as tall as the room leaves above the line under it.
    const fit = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      setSize(Math.round(Math.max(64, Math.min(width * 0.64, (height - 40) * 1.2, 240))))
    })
    fit.observe(el)
    return () => fit.disconnect()
  }, [])

  // It arrives about 1.5 s into the hero's entrance, however late the script woke: the entrance's
  // own CSS animations say when it began (on a first load, before the script ran; times only, a
  // scroll-driven animation starts at a scroll position). Not begun yet: it all starts together.
  useLayoutEffect(() => {
    const p = words.current
    if (!shown || !p) return
    const entrance = p.closest('section')?.getAnimations({ subtree: true }) ?? []
    const began = Math.min(...entrance.flatMap((a) => (typeof a.startTime === 'number' ? [a.startTime] : [])))
    p.style.setProperty('--after', `${Number.isFinite(began) ? Math.max(0, began + 1500 - performance.now()) : 1500}ms`)
  }, [shown])

  let content = null
  if (shown) {
    const days = daysUntil(wedding.startsAt, now)
    const over = now >= Date.parse(wedding.endsAt)
    const line = over ? 'Just married' : days > 0 ? `${days === 1 ? 'day' : 'days'} to go` : 'Today is the day'
    content = (
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
        {/* `--after`, set above, is inherited by both lines; the second follows two steps behind (`--i`). */}
        <p ref={words} className="drift flex flex-col items-center">
          {days > 0 && !over && (
            <span className="enter font-serif leading-[0.8] text-ivory/[0.11]" style={{ fontSize: size }}>
              {days}
              <span className="sr-only"> </span>
            </span>
          )}
          <span className="enter mt-3 text-eyebrow font-medium text-ivory uppercase [--i:2]">{line}</span>
        </p>
      </div>
    )
  }
  return (
    <div ref={room} className={`relative ${className}`}>
      {content}
    </div>
  )
}
