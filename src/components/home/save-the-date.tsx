import { AddToCalendar } from '@/components/site/add-to-calendar'
import { wedding } from '@/content/wedding'
import { dayOf, formatLongDate, formatMonth, formatMonthYear, formatWeekday } from '@/lib/format'

import { Heading } from './heading'

const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S']

/**
 * Save the date: the wedding's month as a small calendar on linen, with the day circled in
 * French Blue by hand (the ring draws itself as it scrolls into view), and the way into a
 * calendar under it (beside it, from 48rem up). All of it follows from `wedding.startsAt`, in the wedding's timezone.
 */
export function SaveTheDate() {
  const { year, month, day } = dayOf(wedding.startsAt)
  const blanks = new Date(Date.UTC(year, month - 1, 1)).getUTCDay()
  const length = new Date(Date.UTC(year, month, 0)).getUTCDate()
  return (
    <section aria-labelledby="save-the-date" className="wrap px-6 pt-16 md:grid md:grid-cols-2 md:gap-x-12 md:px-0 md:pt-28 lg:gap-x-20">
      <Heading id="save-the-date" eyebrow="Save the date" className="md:col-start-2 md:self-end md:text-left">
        A {formatWeekday(wedding.startsAt)} in <em className="text-ink">{formatMonth(wedding.startsAt)}</em>
      </Heading>

      {/* Measure the stationary box for the vine, independent of the reveal's translation. */}
      <div data-journey-calendar className="mx-auto mt-9 max-w-[21rem] md:col-start-1 md:row-span-2 md:row-start-1 md:mx-0 md:mt-0 md:max-w-none">
        <figure className="reveal rounded-3xl bg-linen px-4 pt-5 pb-4 text-center lg:px-8 lg:pt-8 lg:pb-6">
          <figcaption className="font-serif text-[1.75rem] leading-none text-ink">
            {formatMonthYear(wedding.startsAt)}
            <span className="sr-only">: the day is {formatLongDate(wedding.startsAt)}</span>
          </figcaption>
          <div aria-hidden className="mt-4 grid grid-cols-7 text-[length:min(0.9375rem,4.6vw)] text-ink-soft">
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
                <span key={d} className="relative flex h-10 items-center lg:h-12 justify-center font-serif text-[length:min(1.6rem,8vw)] text-french">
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
                <span key={d} className="flex h-10 items-center justify-center tabular-nums lg:h-12">
                  {d}
                </span>
              ),
            )}
          </div>
        </figure>
      </div>

      <div className="mt-8 flex justify-center md:col-start-2 md:justify-start md:self-start">
        <AddToCalendar />
      </div>
    </section>
  )
}
