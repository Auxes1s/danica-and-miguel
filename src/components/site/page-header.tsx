import { useEffect, useRef, type ReactNode } from 'react'

import firefly from '@/assets/ornaments/firefly.svg'

import { Garland } from './fairy-lights'
import { SiteMenu } from './site-menu'
import { WildflowerSprig } from './wildflower-sprig'

/** The swags that join the string on a wider window (`Garland`): one about every 30rem. */
export const MORE_LIGHTS = ['hidden sm:block', 'hidden xl:block', 'hidden min-[108rem]:block']

/**
 * A shared header for the guest pages, under the same string of fairy lights the home page and
 * the RSVP hang: the garden follows the guest onto every page. `lights={false}` where the page
 * hangs its own (the RSVP's scene). `focusTitle` gives the RSVP confirmation focus so a screen
 * reader reads the new heading when it appears. `children` follow the title on a phone, and stand
 * beside it from 48rem up.
 */
export function PageHeader({ eyebrow, title, lead, focusTitle = false, lights = true, children }: { eyebrow: string; title: ReactNode; lead?: ReactNode; focusTitle?: boolean; lights?: boolean; children?: ReactNode }) {
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    if (focusTitle) heading.current?.focus({ preventScroll: true })
  }, [focusTitle])
  return (
    <div className="pt-safe relative isolate">
      {lights && (
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-24 overflow-clip">
          <Garland more={MORE_LIGHTS} hanging className="-top-1 -left-4 h-20 w-[calc(100%+2rem)]" sag={0.45} count={15} />
        </div>
      )}
      <WildflowerSprig width={72} className="-right-3 top-12 -z-10 -scale-x-100 opacity-65 lg:right-6" />
      <div className="wrap px-5 md:px-0">
        <div className="flex min-h-12 flex-wrap items-center justify-between gap-y-2 md:mt-10 short:mt-0">
          <p className="enter flex items-center gap-1.5 text-eyebrow font-medium text-olive uppercase">
            {eyebrow}
            <img src={firefly} alt="" className="size-4 shrink-0" />
          </p>
          <SiteMenu />
        </div>
        <div className={children ? 'md:mt-8 md:grid md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-x-12 lg:gap-x-20 short:mt-2' : 'md:mt-8 short:mt-0'}>
          <header>
            <h1 ref={heading} tabIndex={focusTitle ? -1 : undefined} className="enter mt-3 font-serif text-display text-french outline-none [--i:1] short:mt-1 short:text-title">
              {title}
            </h1>
            {lead && <p className="enter mt-3 max-w-[34ch] text-lead text-ink-soft [--i:2] short:mt-1 short:max-w-none short:text-base">{lead}</p>}
          </header>
          {children}
        </div>
      </div>
    </div>
  )
}
