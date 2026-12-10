import { Home09Icon, InformationCircleIcon, MailOpen01Icon, MenuTwoLineIcon, Notification03Icon, Tick02Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { useMatchRoute, useNavigate } from '@tanstack/react-router'

import { GlassButtonGroup, GlassButtonGroupItem } from '@/components/liquid-glass'
import { GlassDropdownMenu, GlassDropdownMenuContent, GlassDropdownMenuItem, GlassDropdownMenuTrigger } from '@/components/liquid-glass/glass-dropdown-menu'

const PAGES = [
  { to: '/', label: 'Home', icon: Home09Icon },
  { to: '/details', label: 'Details', icon: InformationCircleIcon },
  { to: '/rsvp', label: 'RSVP', icon: MailOpen01Icon },
  { to: '/updates', label: 'Updates', icon: Notification03Icon },
] as const

/**
 * The glass is painted in the colour of the page it sits on, so the pill reads as a bubble of the
 * page (its rim catching the light) rather than a chip laid over it; the list that swells out of
 * it takes the same colour.
 */
const TONES = {
  /** The home hero. */
  blue: { pill: 'bg-french text-ivory ring-ivory/35', item: 'text-ivory' },
  /** Every other page. */
  ivory: { pill: 'bg-ivory text-french-deep ring-french-deep/20', item: 'text-ink' },
}

/**
 * The site's menu: a small "Menu" pill at the top right of every page (in the hero on home) that
 * swells into a glass list of the pages, the current one ticked.
 *
 * The pill is the kit's tinted glass in the colour of what is behind it (`on`): French Blue over
 * the hero, ivory everywhere else. The kit's own trigger is clear glass at a fixed tint, white on
 * a light page and black on a dark one, which over the blue hero came out a near-black pill.
 * A one-item GlassButtonGroup is the kit's documented way to give a dropdown's anchor a colour.
 *
 * It sits in the page and scrolls away with it, never pinned: iOS 26 Safari paints a solid band
 * behind its status bar or toolbar whenever a fixed or sticky element sits near that edge, and
 * the site's look is the page rolling under Safari's translucent bars. A tap on the status bar
 * brings the guest back up to it.
 */
export function SiteMenu({ on = 'ivory', className = '' }: { on?: keyof typeof TONES; className?: string }) {
  const navigate = useNavigate()
  const matchRoute = useMatchRoute()
  const current = PAGES.find((page) => matchRoute({ to: page.to, fuzzy: page.to !== '/' }))?.to
  const tone = TONES[on]
  return (
    <GlassDropdownMenu>
      {/* The hairline ring is the look without WebGL2 (the pill is the page's own colour): the kit drops it once the glass draws. */}
      <GlassButtonGroup aria-label="Site" className={`ring-1 ring-inset ${tone.pill} ${className}`}>
        <GlassDropdownMenuTrigger asChild>
          <GlassButtonGroupItem className="font-medium">
            <HugeiconsIcon icon={MenuTwoLineIcon} />
            Menu
          </GlassButtonGroupItem>
        </GlassDropdownMenuTrigger>
      </GlassButtonGroup>
      <GlassDropdownMenuContent align="end" className="min-w-44">
        {PAGES.map((page) => (
          <GlassDropdownMenuItem
            key={page.to}
            aria-current={page.to === current ? 'page' : undefined}
            className={`${tone.item} ${page.to === current ? 'font-semibold' : ''}`}
            onSelect={() => navigate({ to: page.to, viewTransition: true })}
          >
            <HugeiconsIcon icon={page.icon} />
            <span className="flex-1">{page.label}</span>
            {page.to === current && <HugeiconsIcon icon={Tick02Icon} />}
          </GlassDropdownMenuItem>
        ))}
      </GlassDropdownMenuContent>
    </GlassDropdownMenu>
  )
}
