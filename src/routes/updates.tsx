import { Cancel01Icon, Share08Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { createFileRoute } from '@tanstack/react-router'
import { useEffect, useState } from 'react'

import { GlassBadge } from '@/components/liquid-glass'
import { PageHeader } from '@/components/site/page-header'
import { useMounted } from '@/components/site/use-mounted'
import { sortedUpdates } from '@/content/updates'
import { pageTitle } from '@/content/wedding'
import { formatAgo, formatShortDate } from '@/lib/format'
import { markUpdatesSeen, unseenUpdateIds } from '@/lib/seen'

export const Route = createFileRoute('/updates')({
  head: () => ({ meta: [{ title: pageTitle('Updates') }] }),
  component: Updates,
})

function Updates() {
  const mounted = useMounted()
  // What was new when the page opened stays marked while the guest reads it; the device
  // remembers it as seen for next time.
  const [fresh, setFresh] = useState<Set<string> | null>(null)
  useEffect(() => {
    // Read once: the first reading wins (an effect that runs twice in development would
    // otherwise read again after marking everything seen).
    const unseen = unseenUpdateIds()
    setFresh((was) => was ?? unseen)
    markUpdatesSeen()
  }, [])

  return (
    <main className="pb-4 md:pb-16">
      <PageHeader eyebrow="Updates" title="News from us" lead="Everything that changes, as the day gets closer. Newest first." />
      <InstallHint />
      <ol className="wrap mt-8 flex flex-col gap-4 px-5 md:mt-12 md:grid md:grid-cols-2 md:items-start md:gap-6 md:px-0">
        {sortedUpdates().map((update, i) => (
          <li key={update.id} className="enter relative" style={{ '--i': i + 3 } as React.CSSProperties}>
            <article className="rounded-3xl bg-linen p-5 lg:p-8">
              <p className="text-eyebrow font-medium text-olive uppercase">
                {update.pinned ? 'Pinned · ' : ''}
                {update.tag} · <time dateTime={update.publishedAt}>{mounted ? formatAgo(update.publishedAt) : formatShortDate(update.publishedAt)}</time>
              </p>
              <h2 className="mt-2 font-serif text-[1.75rem] leading-tight text-ink">{update.title}</h2>
              <div className="mt-2 flex flex-col gap-2 text-ink-soft">
                {update.body.map((p, j) => (
                  <p key={j}>{p}</p>
                ))}
              </div>
            </article>
            {fresh?.has(update.id) && <GlassBadge className="absolute -top-2.5 right-5 bg-french text-ivory">New</GlassBadge>}
          </li>
        ))}
      </ol>
    </main>
  )
}

const HINT = 'md:install-hint-dismissed'

/**
 * On an iPhone in Safari (not yet added to the Home Screen), a quiet note on how to keep the
 * site one tap away: Share, then Add to Home Screen. Dismissed once, gone for good.
 */
function InstallHint() {
  const [show, setShow] = useState(false)
  useEffect(() => {
    const ios = /iPhone|iPad|iPod/.test(navigator.userAgent)
    const standalone = matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone
    let dismissed = false
    try {
      dismissed = !!localStorage.getItem(HINT)
    } catch {}
    setShow(ios && !standalone && !dismissed)
  }, [])
  if (!show) return null
  return (
    <div className="wrap px-5 md:px-0">
      <div className="enter mt-6 flex items-start gap-3 rounded-3xl border border-french/15 p-4 [--i:3]">
        <HugeiconsIcon icon={Share08Icon} className="mt-0.5 size-5 shrink-0 text-french" />
        <p className="text-sm text-ink-soft">
          <span className="font-medium text-ink">Keep it on your Home Screen.</span> Tap Share, then “Add to Home Screen”: news and the RSVP open like an app.
        </p>
        <button
          type="button"
          aria-label="Dismiss"
          className="-m-3 grid size-11 shrink-0 place-items-center text-ink-soft"
          onClick={() => {
            setShow(false)
            try {
              localStorage.setItem(HINT, '1')
            } catch {}
          }}
        >
          <HugeiconsIcon icon={Cancel01Icon} className="size-4" />
        </button>
      </div>
    </div>
  )
}
