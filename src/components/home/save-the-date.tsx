import { AddToCalendar } from '@/components/site/add-to-calendar'
import { wedding } from '@/content/wedding'
import { dayOf, formatLongDate, formatMonth, formatMonthYear, formatWeekday } from '@/lib/format'

import { Heading } from './heading'

const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S']

/**
 * Save the date: the wedding's month as a small calendar on linen, with the day circled in
 * French Blue by hand (the ring draws itself as it scrolls into view), and the way into a
 * calendar under it. All of it follows from `wedding.startsAt`, in the wedding's timezone.
 */
export function SaveTheDate() {
  const { year, month, day } = dayOf(wedding.startsAt)
  const blanks = new Date(Date.UTC(year, month - 1, 1)).getUTCDay()
  const length = new Date(Date.UTC(year, month, 0)).getUTCDate()
  return (
    <section aria-labelledby="save-the-date" className="px-6 pt-16">
      <Heading id="save-the-date" eyebrow="Save the date">
        A {formatWeekday(wedding.startsAt)} in <em className="text-ink">{formatMonth(wedding.startsAt)}</em>
      </Heading>

      {/* Measure the stationary box for the vine, independent of the reveal's translation. */}
      <div data-journey-calendar className="mx-auto mt-9 max-w-[21rem]">
        <figure className="reveal rounded-[1.75rem] bg-linen px-4 pt-5 pb-4 text-center">
          <figcaption className="font-serif text-[1.75rem] leading-none text-ink">
            {formatMonthYear(wedding.startsAt)}
            <span className="sr-only">: the day is {formatLongDate(wedding.startsAt)}</span>
          </figcaption>
          <div aria-hidden className="mt-4 grid grid-cols-7 text-[0.9375rem] text-ink-soft">
            {WEEKDAYS.map((d, i) => (
              <span key={i} className="pb-1.5 text-[0.625rem] font-medium tracking-[0.2em] text-olive">
                {d}
              </span>
            ))}
            {Array.from({ length: blanks }, (_, i) => (
              <span key={`blank-${i}`} />
            ))}
            {Array.from({ length }, (_, i) => i + 1).map((d) =>
              d === day ? (
                <span key={d} className="relative flex h-10 items-center justify-center font-serif text-[1.6rem] text-french">
                  {d}
                  <svg viewBox="0 0 48 40" fill="none" className="ink absolute -inset-x-1.5 -inset-y-1 overflow-visible text-french">
                    <path
                      pathLength={1}
                      d="M35 7C27 2 13 3 7 11C1 19 5 31 17 35C29 39 43 33 45 22C47 12 38 5 26 6"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>
              ) : (
                <span key={d} className="flex h-10 items-center justify-center tabular-nums">
                  {d}
                </span>
              ),
            )}
          </div>
        </figure>
      </div>

      <div className="mt-8 flex justify-center">
        <AddToCalendar />
      </div>
    </section>
  )
}
