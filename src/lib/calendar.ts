import { venueById, wedding } from '@/content/wedding'

/** The event as calendars want it: UTC, basic format (20270612T080000Z). */
const utc = (iso: string) => new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')

const title = () => `${wedding.couple.first} & ${wedding.couple.second}'s wedding`
const place = () => {
  const venue = venueById('ceremony')
  return venue ? `${venue.name}, ${venue.address}` : wedding.city
}

/** Escapes text for an iCalendar property value (RFC 5545 §3.3.11). */
const icsText = (text: string) => text.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1')

/** An .ics file with the day in it: Apple Calendar, Outlook, and anything else that opens one. */
export function weddingIcs(siteUrl: string) {
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//miguel-danica//wedding//EN',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:wedding-${utc(wedding.startsAt)}@miguel-danica`,
    `DTSTAMP:${utc(new Date().toISOString())}`,
    `DTSTART:${utc(wedding.startsAt)}`,
    `DTEND:${utc(wedding.endsAt)}`,
    `SUMMARY:${icsText(title())}`,
    `LOCATION:${icsText(place())}`,
    `DESCRIPTION:${icsText(`Details and updates: ${siteUrl}`)}`,
    `URL:${siteUrl}`,
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].join('\r\n')
}

/** Google Calendar's "add event" page, filled in. */
export function googleCalendarUrl(siteUrl: string) {
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: title(),
    dates: `${utc(wedding.startsAt)}/${utc(wedding.endsAt)}`,
    location: place(),
    details: `Details and updates: ${siteUrl}`,
  })
  return `https://calendar.google.com/calendar/render?${params}`
}

/** Downloads the .ics file; on an iPhone, Safari offers to add it to Calendar. */
export function downloadIcs(siteUrl: string) {
  const blob = new Blob([weddingIcs(siteUrl)], { type: 'text/calendar;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = Object.assign(document.createElement('a'), { href: url, download: 'miguel-danica-wedding.ics' })
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

/** Apple Maps on Apple devices, Google Maps everywhere else. Call after mount (reads the user agent). */
export function mapsUrl(query: string) {
  const apple = /iPhone|iPad|Macintosh/.test(navigator.userAgent)
  const q = encodeURIComponent(query)
  return apple ? `https://maps.apple.com/?q=${q}` : `https://www.google.com/maps/search/?api=1&query=${q}`
}
