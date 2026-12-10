import type { ReactNode } from 'react'

import { DraftMark } from './draft-mark'
import { SiteMenu } from './site-menu'
import { Sprig } from './sprig'

/** The top of an inner page: an eyebrow and the menu, a serif title in French Blue, a line under it, and a sprig of greenery. */
export function PageHeader({ eyebrow, title, lead, children }: { eyebrow: string; title: ReactNode; lead?: ReactNode; children?: ReactNode }) {
  return (
    <header className="pt-safe relative isolate px-5">
      <Sprig flip className="top-10 -right-6 -z-10 h-36 w-32 opacity-70" />
      <div className="flex min-h-12 items-center justify-between">
        <p className="enter text-eyebrow font-medium text-olive uppercase">{eyebrow}</p>
        <div className="flex items-center gap-2">
          <DraftMark />
          <SiteMenu />
        </div>
      </div>
      <h1 className="enter mt-3 font-serif text-display text-french [--i:1]">{title}</h1>
      {lead && <p className="enter mt-3 max-w-[34ch] text-lead text-ink-soft [--i:2]">{lead}</p>}
      {children}
    </header>
  )
}
