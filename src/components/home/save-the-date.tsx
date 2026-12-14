import { useEffect, useRef } from 'react'

import { AddToCalendar } from '@/components/site/add-to-calendar'
import { wedding } from '@/content/wedding'
import { dayOf, formatLongDate, formatMonth, formatMonthYear, formatWeekday } from '@/lib/format'

import { Heading } from './heading'

const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S']
const MONTHS_TO_FLIP = 6
const FLIP_LEAD_PX = 48
const FLIP_DEADLINE_PX = 64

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
    if (reducedMotion.matches) return

    const pages = [...figure.querySelectorAll<HTMLElement>('.calendar-page-previous')].reverse()
    let turn = 0
    let frame = 0

    const turnPage = () => {
      const underneath = pages[turn + 1]
      if (underneath) underneath.dataset.turn = 'ready'
      pages[turn].dataset.turn = 'playing'
    }

    const onAnimationEnd = (event: AnimationEvent) => {
      if (event.animationName === 'calendar-circle') {
        finish()
        return
      }
      if (event.animationName !== 'calendar-flip') return
      delete pages[turn].dataset.turn
      turn += 1
      if (turn < pages.length) turnPage()
      else figure.dataset.flip = 'marking'
    }

    const update = () => {
      frame = 0
      const distance = figure.getBoundingClientRect().top - window.innerHeight
      // Settle on the circled date before the first row comes into view.
      if (distance <= -FLIP_DEADLINE_PX) {
        finish()
        return
      }
      if (distance > FLIP_LEAD_PX || figure.dataset.flip) return
      figure.dataset.flip = 'playing'
      turnPage()
    }

    const onViewportChange = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }

    const finish = () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', onViewportChange)
      window.removeEventListener('resize', onViewportChange)
      reducedMotion.removeEventListener('change', finish)
      figure.removeEventListener('animationend', onAnimationEnd)
      for (const page of pages) delete page.dataset.turn
      delete figure.dataset.flip
    }

    window.addEventListener('scroll', onViewportChange, { passive: true })
    window.addEventListener('resize', onViewportChange)
    reducedMotion.addEventListener('change', finish)
    figure.addEventListener('animationend', onAnimationEnd)
    update()
    return finish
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
