import { useEffect, useRef, type ReactNode } from 'react'

import { SiteMenu } from './site-menu'
import { Sprig } from './sprig'

/**
 * The top of an inner page: an eyebrow and the menu, a serif title in French Blue, a line under
 * it, and a sprig of greenery. `focusTitle` gives the title the focus as it appears, for a view
 * that replaces another in place (the RSVP's confirmation), so a screen reader reads it.
 */
export function PageHeader({ eyebrow, title, lead, focusTitle = false, children }: { eyebrow: string; title: ReactNode; lead?: ReactNode; focusTitle?: boolean; children?: ReactNode }) {
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    if (focusTitle) heading.current?.focus({ preventScroll: true })
  }, [focusTitle])
  return (
    <header className="pt-safe relative isolate px-5">
      <Sprig flip className="top-10 -right-6 -z-10 h-36 w-32 opacity-70" />
      <div className="flex min-h-12 items-center justify-between">
        <p className="enter text-eyebrow font-medium text-olive uppercase">{eyebrow}</p>
        <SiteMenu />
      </div>
      <h1 ref={heading} tabIndex={focusTitle ? -1 : undefined} className="enter mt-3 font-serif text-display text-french outline-none [--i:1]">
        {title}
      </h1>
      {lead && <p className="enter mt-3 max-w-[34ch] text-lead text-ink-soft [--i:2]">{lead}</p>}
      {children}
    </header>
  )
}
