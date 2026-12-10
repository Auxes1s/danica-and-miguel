/**
 * News for guests, newest first. Add a post at the top and deploy: guests who have visited
 * before see a "New" badge on it and a toast on their next visit.
 *
 * WIREFRAME: these posts are samples that show the layout, not news.
 */

export type Update = {
  id: string
  /** ISO 8601. Decides the order and what counts as new for a returning guest. */
  publishedAt: string
  title: string
  /** One short word, shown above the title. */
  tag: 'Travel' | 'Schedule' | 'RSVP' | 'Note'
  /** Paragraphs, plain text. */
  body: string[]
  pinned?: boolean
}

export const updates: Update[] = [
  {
    id: 'site-is-live',
    publishedAt: '2026-12-10T09:00:00+08:00',
    title: '[Sample] Our website is live',
    tag: 'Note',
    body: ['[Sample post. Everything about the day will live here: the details, the RSVP, and news as it gets closer.]', '[Tip: add this site to your Home Screen to keep it one tap away.]'],
    pinned: true,
  },
  {
    id: 'rsvp-open',
    publishedAt: '2026-12-09T09:00:00+08:00',
    title: '[Sample] RSVPs are open',
    tag: 'RSVP',
    body: ['[Sample post. Use the code on your invitation to reply for everyone it includes.]'],
  },
]

/** Pinned first, then newest first. */
export const sortedUpdates = () =>
  [...updates].sort((a, b) => (!!a.pinned === !!b.pinned ? Date.parse(b.publishedAt) - Date.parse(a.publishedAt) : a.pinned ? -1 : 1))
