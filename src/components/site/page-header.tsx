import type { ReactNode } from 'react'

import { DraftMark } from './draft-mark'

/** The top of an inner page: an eyebrow, a serif title and a line under it. */
export function PageHeader({ eyebrow, title, lead, children }: { eyebrow: string; title: ReactNode; lead?: ReactNode; children?: ReactNode }) {
  return (
    <header className="pt-safe relative px-5">
      <div className="flex min-h-12 items-center justify-between">
        <p className="enter text-eyebrow font-medium text-ivory-soft uppercase">{eyebrow}</p>
        <DraftMark />
      </div>
      <h1 className="enter mt-3 font-serif text-display text-ivory [--i:1]">{title}</h1>
      {lead && <p className="enter mt-3 max-w-[34ch] text-lead text-ivory-soft [--i:2]">{lead}</p>}
      {children}
    </header>
  )
}
