import { useEffect, useRef, type ReactNode } from 'react'

import firefly from '@/assets/ornaments/firefly.svg'

import { FairyLights } from './fairy-lights'
import { SiteMenu } from './site-menu'
import { WildflowerSprig } from './wildflower-sprig'

/**
 * A shared header for the guest pages, under the same string of fairy lights the home page and
 * the RSVP hang: the garden follows the guest onto every page. `lights={false}` where the page
 * hangs its own (the RSVP's scene). `focusTitle` gives the RSVP confirmation focus so a screen
 * reader reads the new heading when it appears.
 */
export function PageHeader({ eyebrow, title, lead, focusTitle = false, lights = true, children }: { eyebrow: string; title: ReactNode; lead?: ReactNode; focusTitle?: boolean; lights?: boolean; children?: ReactNode }) {
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    if (focusTitle) heading.current?.focus({ preventScroll: true })
  }, [focusTitle])
  return (
    <header className="pt-safe relative isolate px-5">
      {lights && (
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-24 overflow-clip">
          <FairyLights hanging className="-top-1 -left-4 h-20 w-[calc(100%+2rem)]" sag={0.45} count={15} />
        </div>
      )}
      <WildflowerSprig width={72} className="-right-3 top-12 -z-10 -scale-x-100 opacity-65" />
      <div className="flex min-h-12 items-center justify-between">
        <p className="enter flex items-center gap-1.5 text-eyebrow font-medium text-olive uppercase">
          {eyebrow}
          <img src={firefly} alt="" className="size-4 shrink-0" />
        </p>
        <SiteMenu />
      </div>
      <h1 ref={heading} tabIndex={focusTitle ? -1 : undefined} className="enter mt-3 font-serif text-display text-french outline-none [--i:1] short:mt-1 short:text-title">
        {title}
      </h1>
      {lead && <p className="enter mt-3 max-w-[34ch] text-lead text-ink-soft [--i:2] short:mt-1 short:max-w-none short:text-base">{lead}</p>}
      {children}
    </header>
  )
}
