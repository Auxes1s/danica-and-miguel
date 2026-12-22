import { Calendar03Icon, GoogleIcon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'

import { GlassButtonGroup, GlassButtonGroupItem, GlassButtonGroupSeparator } from '@/components/liquid-glass'
import { downloadIcs, googleCalendarUrl } from '@/lib/calendar'

import { useMounted } from './use-mounted'

/** The site's own address: VITE_SITE_URL when the build sets it, else where the page is served from. */
export const siteUrl = () => import.meta.env.VITE_SITE_URL ?? new URL(import.meta.env.BASE_URL, window.location.origin).href

/** Two ways into a calendar, as one body of glass: the .ics file (Apple, Outlook) and Google's page. */
export function AddToCalendar({ className = '' }: { className?: string }) {
  // The Google link carries the site's address, known only in the browser.
  const mounted = useMounted()
  return (
    <GlassButtonGroup aria-label="Add to calendar" size="lg" className={`max-w-full bg-french p-0! text-ivory ${className}`}>
      <GlassButtonGroupItem className="h-12! min-w-0 pl-[min(1.375rem,2.8vw+0.5rem)]!" onClick={() => downloadIcs(siteUrl())}>
        <HugeiconsIcon icon={Calendar03Icon} />
        Add to Calendar
      </GlassButtonGroupItem>
      <GlassButtonGroupSeparator />
      <GlassButtonGroupItem aria-label="Add to Google Calendar" className="h-12! pr-5.5!" asChild>
        <a href={mounted ? googleCalendarUrl(siteUrl()) : 'https://calendar.google.com'} target="_blank" rel="noopener noreferrer">
          <HugeiconsIcon icon={GoogleIcon} />
        </a>
      </GlassButtonGroupItem>
    </GlassButtonGroup>
  )
}
