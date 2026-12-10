import { wedding } from '@/content/wedding'

// Every date and time on the site is shown in the wedding's own timezone, so a guest abroad
// reads the same "4:00 PM" as the invitation, and the server render matches the browser's.

const fmt = (options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-US', { timeZone: wedding.timeZone, ...options })

const longDate = fmt({ weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })
const shortDate = fmt({ month: 'short', day: 'numeric', year: 'numeric' })
const dayMonth = fmt({ weekday: 'short', month: 'short', day: 'numeric' })
const time = fmt({ hour: 'numeric', minute: '2-digit' })

/** Saturday, June 12, 2027 */
export const formatLongDate = (iso: string) => longDate.format(new Date(iso))
/** Jun 12, 2027 */
export const formatShortDate = (iso: string) => shortDate.format(new Date(iso))
/** Sat, Jun 12 */
export const formatDayMonth = (iso: string) => dayMonth.format(new Date(iso))
/** 4:00 PM */
export const formatTime = (iso: string) => time.format(new Date(iso))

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
