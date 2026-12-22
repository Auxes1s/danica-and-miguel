import { useNavigate } from '@tanstack/react-router'
import { useEffect, useRef, useState } from 'react'

import { GlassButton } from '@/components/liquid-glass'
import { AddToCalendar } from '@/components/site/add-to-calendar'
import { PageHeader } from '@/components/site/page-header'
import { wedding } from '@/content/wedding'
import { formatLongDate, formatShortDate } from '@/lib/format'
import { CODE_PATTERN, RsvpError, normalizeCode, rememberCode, rememberedCode, rsvpBackend, rsvpClosed, type Lookup, type SavedReply } from '@/lib/rsvp'

import { FindInvitation } from './find-invitation'
import { PhotoSection } from './photo-line'
import { ReplySummary } from './reply-summary'
import { RsvpForm } from './rsvp-form'
import { RsvpScene } from './scene'

type View =
  /** The code form: also the prerendered page, before anything about the guest is known.
      `opening` is a code from the link or this device, being opened. */
  | { kind: 'find'; error?: string; opening?: string }
  | { kind: 'form'; lookup: Lookup }
  | { kind: 'done'; lookup: Lookup & { reply: SavedReply }; fresh: boolean }

/**
 * The RSVP: find the invitation by its code, reply for everyone on it, and see the reply.
 * Everything here runs in the browser after the page loads (the page is static).
 */
export function RsvpPage({ linkCode }: { linkCode?: string }) {
  const navigate = useNavigate()
  const [view, setView] = useState<View>({ kind: 'find' })
  // Arriving from the home page's empty print (…/rsvp#send-photos): once the reply opens, go to the photo line.
  const toPhotos = useRef(false)

  useEffect(() => {
    if (view.kind !== 'done' || !toPhotos.current) return
    toPhotos.current = false
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    document.getElementById('send-photos')?.scrollIntoView({ block: 'start', behavior: reduced ? 'instant' : 'smooth' })
  }, [view])

  /** Opens the invitation for this code; resolves with a problem to show, or null. */
  const open = async (raw: string): Promise<string | null> => {
    const code = normalizeCode(raw)
    if (!CODE_PATTERN.test(code)) return 'That doesn’t look like an invitation code. It has 8 letters and numbers: check for typos.'
    try {
      const lookup = await rsvpBackend().lookup(code)
      if (!lookup) return 'We couldn’t find that code. Check it against your invitation.'
      rememberCode(code)
      // A reply already sent shows as it is (it can't be changed once replies close); past the
      // deadline an invitation with none can't be answered, so the closed card says so.
      if (lookup.reply) setView({ kind: 'done', lookup: { ...lookup, reply: lookup.reply }, fresh: false })
      else if (rsvpClosed()) setView({ kind: 'find' })
      else setView({ kind: 'form', lookup })
      window.scrollTo({ top: 0 })
      return null
    } catch (error) {
      return error instanceof RsvpError ? error.message : 'Something went wrong. Please try again.'
    }
  }

  useEffect(() => {
    // A code from the invitation's QR link is read once, then taken out of the address bar,
    // so a screenshot or a shared link doesn't carry it. The device remembers it instead.
    if (linkCode) void navigate({ to: '/rsvp', search: {}, replace: true })
    toPhotos.current = window.location.hash === '#send-photos'
    const code = linkCode || rememberedCode()
    if (!code) return
    // The form shows the code while it opens: no screen of its own in between.
    setView({ kind: 'find', opening: normalizeCode(code) })
    void open(code).then((problem) => {
      if (problem) setView({ kind: 'find', error: linkCode ? problem : undefined })
    })
    // Once, on arrival.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (view.kind === 'form') {
    return (
      <main className="relative isolate min-h-dvh overflow-hidden">
        <RsvpScene />
        <RsvpForm
          lookup={view.lookup}
          onExit={() => setView(view.lookup.reply ? { kind: 'done', lookup: { ...view.lookup, reply: view.lookup.reply }, fresh: false } : { kind: 'find' })}
          onSent={(reply) => {
            setView({ kind: 'done', lookup: { party: view.lookup.party, reply }, fresh: true })
            window.scrollTo({ top: 0 })
          }}
        />
      </main>
    )
  }

  if (view.kind === 'done') {
    const { party, reply } = view.lookup
    const anyone = reply.guests.some((g) => g.attending)
    return (
      <main className="relative isolate min-h-dvh overflow-hidden">
        <RsvpScene />
        <PageHeader
          lights={false}
          focusTitle
          eyebrow={view.fresh ? 'Reply sent' : 'Your reply'}
          title={
            anyone ? (
              <>
                See you <em className="text-ink">there!</em>
              </>
            ) : (
              'We’ll miss you'
            )
          }
          lead={`${party.label} · sent ${formatShortDate(reply.updatedAt)}`}
        />
        <div className="rsvp-step wrap mt-8 flex flex-col gap-6 px-5 md:mt-12 md:grid md:grid-cols-2 md:grid-rows-[repeat(5,auto)_1fr] md:gap-x-12 md:px-0 lg:gap-x-20 pb-[calc(env(safe-area-inset-bottom)+2rem)]">
          <ReplySummary party={party} reply={reply} />
          <div className="md:col-start-2 md:row-span-6 md:row-start-1">
            <PhotoSection key={party.code} code={party.code} />
          </div>
          {anyone && <AddToCalendar className="self-start md:col-start-1 md:justify-self-start" />}
          {!rsvpClosed() && (
            <div className="flex flex-col gap-2 md:col-start-1">
              <GlassButton size="lg" tint={0.35} onClick={() => setView({ kind: 'form', lookup: view.lookup })}>
                Change our reply
              </GlassButton>
              <p className="px-1 text-center text-sm text-ink-soft">Plans change: you can update it until {formatShortDate(wedding.rsvp.deadline)}.</p>
            </div>
          )}
          {rsvpBackend().kind === 'demo' && <p className="text-center text-sm text-ink-soft md:col-start-1">Preview mode: this reply and your photos are kept on this device only.</p>}
          <button type="button" className="mx-auto min-h-11 cursor-pointer text-sm text-ink-soft underline underline-offset-4 md:col-start-1" onClick={() => setView({ kind: 'find' })}>
            Not {party.label}? Use another code
          </button>
        </div>
      </main>
    )
  }

  return (
    <main className="relative isolate min-h-dvh overflow-hidden">
      <RsvpScene />
      <PageHeader lights={false} eyebrow="RSVP" title="Kindly reply" lead={`For everyone on your invitation, by ${formatLongDate(wedding.rsvp.deadline)}.`}>
        <FindInvitation key={view.error ?? 'find'} onFind={open} initialError={view.error} opening={view.opening} />
      </PageHeader>
    </main>
  )
}
