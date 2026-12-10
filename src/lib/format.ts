import { wedding } from '@/content/wedding'

// Every date and time on the site is shown in the wedding's own timezone, so a guest abroad
// reads the same "4:00 PM" as the invitation, and the server render matches the browser's.

const fmt = (options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-US', { timeZone: wedding.timeZone, ...options })

const longDate = fmt({ weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })
const shortDate = fmt({ month: 'short', day: 'numeric', year: 'numeric' })
const dayMonth = fmt({ weekday: 'short', month: 'short', day: 'numeric' })
const time = fmt({ hour: 'numeric', minute: '2-digit' })
const weekday = fmt({ weekday: 'long' })
const month = fmt({ month: 'long' })
const monthYear = fmt({ month: 'long', year: 'numeric' })
const calendarDay = fmt({ year: 'numeric', month: 'numeric', day: 'numeric' })

/** Saturday, June 12, 2027 */
export const formatLongDate = (iso: string) => longDate.format(new Date(iso))
/** Jun 12, 2027 */
export const formatShortDate = (iso: string) => shortDate.format(new Date(iso))
/** Sat, Jun 12 */
export const formatDayMonth = (iso: string) => dayMonth.format(new Date(iso))
/** 4:00 PM */
export const formatTime = (iso: string) => time.format(new Date(iso))
/** Friday */
export const formatWeekday = (iso: string) => weekday.format(new Date(iso))
/** July */
export const formatMonth = (iso: string) => month.format(new Date(iso))
/** July 2027 */
export const formatMonthYear = (iso: string) => monthYear.format(new Date(iso))

/** The calendar day a moment falls on, in the wedding's timezone: { year: 2027, month: 7, day: 9 }. */
export function dayOf(at: string | number) {
  const parts = calendarDay.formatToParts(new Date(at))
  const part = (type: Intl.DateTimeFormatPartTypes) => Number(parts.find((p) => p.type === type)?.value)
  return { year: part('year'), month: part('month'), day: part('day') }
}

/** Calendar days from `now` to the day of `iso`, in the wedding's timezone: 1 the day before, 0 on the day. */
export function daysUntil(iso: string, now: number) {
  const utc = ({ year, month, day }: ReturnType<typeof dayOf>) => Date.UTC(year, month - 1, day)
  return Math.round((utc(dayOf(iso)) - utc(dayOf(now))) / 864e5)
}

/** "3 days ago", for update timestamps; falls back to the date after a week. */
export function formatAgo(iso: string, now = Date.now()) {
  const minutes = Math.round((now - Date.parse(iso)) / 60000)
  if (minutes < 1) return 'just now'
  if (minutes < 60) return `${minutes} min ago`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours} h ago`
  const days = Math.round(hours / 24)
  if (days < 7) return `${days} day${days === 1 ? '' : 's'} ago`
  return formatShortDate(iso)
}
