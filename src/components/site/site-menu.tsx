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
 * The pill is glass painted a blue a little lighter than what it sits on, so it reads as blue
 * glass catching the light rather than a chip laid over the page; the list that swells out of it
 * takes the same colour.
 */
const TONES = {
  /** The home hero, French Blue. */
  blue: { pill: 'bg-azure text-ivory ring-ivory/35', item: 'text-ivory' },
  /** Every other page, ivory. */
  ivory: { pill: 'bg-mist text-french-deep ring-french-deep/20', item: 'text-french-deep' },
}

/**
 * The site's menu: a small "Menu" pill that swells into a glass list of the pages, the current one
 * ticked: the kit's GlassDropdownMenu. At the top right of every inner page; on home, beside the
 * RSVP button at the foot of the hero, so the top of the hero is the garland's alone.
 *
 * The dropdown's own trigger is glass at a fixed 60% tint, black on a dark page (a near-black pill
 * over the blue hero) and white on a light one, and it is the only glass the swell can grow from.
 * So the pill is a one-item tinted GlassButtonGroup, the kit's documented way to colour a
 * dropdown's anchor: solid glass in its own colour (`on`), with the swell intact. It cannot be
 * see-through: the fairy lights pass behind it rather than show through it.
 *
 * It sits in the page and scrolls away with it, never pinned: iOS 26 Safari paints a solid band
 * behind its status bar or toolbar whenever a fixed or sticky element sits near that edge, and
 * the site's look is the page rolling under Safari's translucent bars. A tap on the status bar
 * brings the guest back up to it.
 */
export function SiteMenu({
  on = 'ivory',
  size = 'md',
  side = 'bottom',
  className = '',
}: {
  on?: keyof typeof TONES
  /** 44px tall, or `lg` (48px) beside a large button, as in the home hero's last row. */
  size?: 'md' | 'lg'
  /** Where the list swells out to: `top` for a pill at the bottom of the screen. */
  side?: 'top' | 'bottom'
  className?: string
}) {
  const navigate = useNavigate()
  const matchRoute = useMatchRoute()
  const current = PAGES.find((page) => matchRoute({ to: page.to, fuzzy: page.to !== '/' }))?.to
  const tone = TONES[on]
  return (
    <GlassDropdownMenu tempo="quick">
      {/* The hairline ring is the look without WebGL2: the kit drops it once the glass draws. */}
      <GlassButtonGroup aria-label="Site" size={size} className={`p-0! ring-1 ring-inset ${tone.pill} ${className}`}>
        {/* The item fills the pill, so all of it takes the tap: 44px, or 48 beside a large button. */}
        <GlassDropdownMenuTrigger asChild>
          <GlassButtonGroupItem className={`font-medium ${size === 'lg' ? 'h-12! px-5.5!' : 'h-11! px-4.5!'}`}>
            <HugeiconsIcon icon={MenuTwoLineIcon} />
            Menu
          </GlassButtonGroupItem>
        </GlassDropdownMenuTrigger>
      </GlassButtonGroup>
      <GlassDropdownMenuContent side={side} align="end" className="min-w-44">
        {PAGES.map((page) => (
          <GlassDropdownMenuItem
            key={page.to}
            aria-current={page.to === current ? 'page' : undefined}
            className={`h-11! ${tone.item} ${page.to === current ? 'font-semibold' : ''}`}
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
