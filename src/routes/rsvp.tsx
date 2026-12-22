import { createFileRoute } from '@tanstack/react-router'

import { RsvpPage } from '@/components/rsvp/rsvp-page'
import { pageTitle } from '@/content/wedding'

export const Route = createFileRoute('/rsvp')({
  // The invitation's QR code can link straight to …/rsvp?code=ABCD2345.
  validateSearch: (search: Record<string, unknown>): { code?: string } => (typeof search.code === 'string' && search.code ? { code: search.code.slice(0, 32) } : {}),
  head: () => ({ meta: [{ title: pageTitle('RSVP') }] }),
  component: Rsvp,
})

function Rsvp() {
  const { code } = Route.useSearch()
  return <RsvpPage linkCode={code} />
}
