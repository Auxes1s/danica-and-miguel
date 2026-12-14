import { useEffect, useRef } from 'react'

import { AddToCalendar } from '@/components/site/add-to-calendar'
import { wedding } from '@/content/wedding'
import { dayOf, formatLongDate, formatMonth, formatMonthYear, formatWeekday } from '@/lib/format'

import { Heading } from './heading'

const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S']
const MONTHS_TO_FLIP = 6
// Viewport fractions where the scroll-driven flip begins (entering from bottom) and settles.
const FLIP_START_VH = 0.92
const FLIP_END_VH = 0.28
const FLIP_SHARE = 0.82

const clamp01 = (n: number) => Math.min(1, Math.max(0, n))

function bendAngle(t: number) {
  if (t <= 0.38) return (t / 0.38) * 21
  if (t <= 0.72) return 21 - ((t - 0.38) / 0.34) * 13
  return 8 * (1 - (t - 0.72) / 0.28)
}

function shadowOpacity(t: number) {
  return t <= 0.48 ? t / 0.48 : (1 - t) / 0.52
}

function backOpacity(t: number) {
  return t <= 0.61 ? 1 : 1 - (t - 0.61) / 0.39
}

function CalendarPaper({ date, markDay = false }: { date: string; markDay?: boolean }) {
  const { year, month, day } = dayOf(date)
  const blanks = new Date(Date.UTC(year, month - 1, 1)).getUTCDay()
  const length = new Date(Date.UTC(year, month, 0)).getUTCDate()
  return (
    <div className="calendar-paper flex flex-col px-4 pt-5 pb-4">
      <p className="font-serif text-[1.75rem] leading-none text-ink">{formatMonthYear(date)}</p>
      <div className="mt-4 grid flex-1 auto-rows-fr grid-cols-7 grid-rows-[auto] text-[0.9375rem] text-ink-soft">
        {WEEKDAYS.map((d, i) => (
          <span key={i} className="pb-1.5 text-[0.625rem] font-medium tracking-[0.2em] text-olive">
            {d}
          </span>
        ))}
        {Array.from({ length: blanks }, (_, i) => (
          <span key={`blank-${i}`} />
        ))}
        {Array.from({ length }, (_, i) => i + 1).map((d) =>
          markDay && d === day ? (
            <span key={d} className="relative flex items-center justify-center font-serif text-[1.6rem] text-french">
              {d}
              <svg viewBox="0 0 48 40" fill="none" className="absolute top-1/2 left-1/2 h-10 w-12 -translate-x-1/2 -translate-y-1/2">
                <path
                  className="calendar-ink"
                  pathLength={1}
                  d="M35 7C27 2 13 3 7 11C1 19 5 31 17 35C29 39 43 33 45 22C47 12 38 5 26 6"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
              </svg>
            </span>
          ) : (
            <span key={d} className="flex items-center justify-center tabular-nums">
              {d}
            </span>
          ),
        )}
      </div>
    </div>
  )
}

function TurningPage({ date }: { date: string }) {
  const paper = <CalendarPaper date={date} />
  return (
    <div className="calendar-page calendar-page-previous">
      <div className="calendar-sheet">
        <div className="calendar-sheet-upper">
          <div className="calendar-sheet-front">{paper}</div>
        </div>
        <div className="calendar-sheet-lower">
          <div className="calendar-sheet-front">{paper}</div>
        </div>
      </div>
    </div>
  )
}

export function SaveTheDate() {
  const calendar = useRef<HTMLElement>(null)
  const date = wedding.startsAt
  const { year, month } = dayOf(date)
  // Paint the oldest month last so it sits on top of the stack.
  const previousMonths = Array.from({ length: MONTHS_TO_FLIP }, (_, index) =>
    new Date(Date.UTC(year, month - index - 2, 15)).toISOString(),
  )

  useEffect(() => {
    const figure = calendar.current
    if (!figure) return

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const pages = [...figure.querySelectorAll<HTMLElement>('.calendar-page-previous')].reverse()
    let frame = 0

    const clear = () => {
      for (const page of pages) {
        delete page.dataset.turn
        page.style.removeProperty('--turn-angle')
        page.style.removeProperty('--turn-bend')
        page.style.removeProperty('--turn-shadow')
        page.style.removeProperty('--turn-back')
      }
      delete figure.dataset.flip
      figure.style.removeProperty('--circle-offset')
    }

    const update = () => {
      frame = 0
      if (reducedMotion.matches) {
        clear()
        return
      }

      const startY = window.innerHeight * FLIP_START_VH
      const endY = window.innerHeight * FLIP_END_VH
      const progress = clamp01((startY - figure.getBoundingClientRect().top) / (startY - endY))

      if (progress >= 1) {
        clear()
        return
      }

      figure.dataset.flip = 'scrubbing'

      if (progress <= 0) {
        for (let i = 0; i < pages.length; i++) {
          if (i === 0) pages[i].dataset.turn = 'ready'
          else delete pages[i].dataset.turn
        }
        figure.style.setProperty('--circle-offset', '1')
        return
      }

      if (progress < FLIP_SHARE) {
        const flipPos = (progress / FLIP_SHARE) * pages.length
        const active = Math.min(pages.length - 1, Math.floor(flipPos))
        const t = flipPos - active

        for (let i = 0; i < pages.length; i++) {
          const page = pages[i]
          if (i === active) {
            page.dataset.turn = 'playing'
            page.style.setProperty('--turn-angle', `${(t * 96).toFixed(2)}deg`)
            page.style.setProperty('--turn-bend', `${bendAngle(t).toFixed(2)}deg`)
            page.style.setProperty('--turn-shadow', shadowOpacity(t).toFixed(3))
            page.style.setProperty('--turn-back', backOpacity(t).toFixed(3))
          } else if (i === active + 1) {
            page.dataset.turn = 'ready'
          } else {
            delete page.dataset.turn
          }
        }
        figure.style.setProperty('--circle-offset', '1')
        return
      }

      for (const page of pages) delete page.dataset.turn
      const circleT = clamp01((progress - FLIP_SHARE) / (1 - FLIP_SHARE))
      figure.style.setProperty('--circle-offset', (1 - circleT).toFixed(3))
    }

    const onViewportChange = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }

    window.addEventListener('scroll', onViewportChange, { passive: true })
    window.addEventListener('resize', onViewportChange)
    reducedMotion.addEventListener('change', onViewportChange)
    update()

    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', onViewportChange)
      window.removeEventListener('resize', onViewportChange)
      reducedMotion.removeEventListener('change', onViewportChange)
      clear()
    }
  }, [])

  return (
    <section aria-labelledby="save-the-date" className="px-6 pt-16">
      <Heading id="save-the-date" eyebrow="Save the date">
        A {formatWeekday(date)} in <em className="text-ink">{formatMonth(date)}</em>
      </Heading>

      <figure ref={calendar} className="wedding-calendar relative mx-auto mt-9 max-w-[21rem] text-center">
        <figcaption className="sr-only">{formatLongDate(date)}</figcaption>
        <div aria-hidden className="calendar-pages">
          <div className="calendar-page">
            <CalendarPaper date={date} markDay />
          </div>
          {previousMonths.map((monthDate) => (
            <TurningPage key={monthDate} date={monthDate} />
          ))}
        </div>
      </figure>

      <div className="mt-8 flex justify-center">
        <AddToCalendar />
      </div>
    </section>
  )
}
