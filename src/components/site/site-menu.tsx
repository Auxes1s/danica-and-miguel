import { Home09Icon, InformationCircleIcon, MailOpen01Icon, MenuTwoLineIcon, Notification03Icon, Tick02Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { useMatchRoute, useNavigate } from '@tanstack/react-router'
import { Menu, MenuContent, MenuTrigger } from '@ui-sdk/react/menu'
import type { CSSProperties } from 'react'

import { GlassButton, GlassCard } from '@/components/liquid-glass'
import { GlassDropdownMenuItem } from '@/components/liquid-glass/glass-dropdown-menu'

const PAGES = [
  { to: '/', label: 'Home', icon: Home09Icon },
  { to: '/details', label: 'Details', icon: InformationCircleIcon },
  { to: '/rsvp', label: 'RSVP', icon: MailOpen01Icon },
  { to: '/updates', label: 'Updates', icon: Notification03Icon },
] as const

/**
 * The glass for each backdrop. The pill is clear glass with a light blue tint, so what is behind
 * it (the fairy lights, the sprig) shows through, bent at the rim; the list is frosted glass of
 * the same blue, heavier so its words read over anything.
 */
const TONES = {
  /** The home hero, French Blue. */
  blue: {
    button: { tint: 0.4, color: '#4aa8ea', label: 'text-ivory', fallback: 'bg-ivory/15! border-ivory/30!' },
    list: { tint: 0.55, color: '#0072bb', item: 'text-ivory' },
  },
  /** Every other page, ivory. */
  ivory: {
    button: { tint: 0.45, color: '#8ec0ec', label: 'text-french-deep', fallback: 'bg-sky/30! border-french-deep/15!' },
    list: { tint: 0.82, color: '#fbf8f1', item: 'text-ink' },
  },
}

/**
 * The site's menu: a small "Menu" pill at the top right of every page (in the hero on home) that
 * opens a glass list of the pages, the current one ticked.
 *
 * Built from the kit's GlassButton and GlassCard on UI SDK's Menu, rather than GlassDropdownMenu:
 * the dropdown's own trigger is glass at a fixed 60% tint (black on a dark page, so a near-black
 * pill over the blue hero), and these two take their tint's amount and colour. The list fades and
 * scales in from the pill, as the kit's submenus do.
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
  const { button, list } = TONES[on]
  return (
    <Menu>
      <MenuTrigger
        render={
          // The tint's colour is read from --glass-tint; the `!` classes are the look before the glass draws (and without WebGL2).
          <GlassButton tint={button.tint} className={`${button.fallback} ${className}`} style={{ '--glass-tint': button.color } as CSSProperties}>
            <span className={`inline-flex items-center gap-2 font-medium ${button.label}`}>
              <HugeiconsIcon icon={MenuTwoLineIcon} />
              Menu
            </span>
          </GlassButton>
        }
      />
      <MenuContent
        data-glass-skip=""
        side="bottom"
        align="end"
        sideOffset={8}
        render={
          <GlassCard
            tint={list.tint}
            blur={10}
            optics={{ tintColor: list.color }}
            className="min-w-44 origin-(--transform-origin) overflow-visible! rounded-3xl p-1.5 text-[15px] outline-none transition-[opacity,scale] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] data-[ending-style]:scale-[0.94] data-[ending-style]:opacity-0 data-[ending-style]:duration-150 data-[starting-style]:scale-[0.94] data-[starting-style]:opacity-0 motion-reduce:scale-100!"
          />
        }
      >
        <div className="flex flex-col">
          {PAGES.map((page) => (
            <GlassDropdownMenuItem
              key={page.to}
              aria-current={page.to === current ? 'page' : undefined}
              className={`${list.item} ${page.to === current ? 'font-semibold' : ''}`}
              onSelect={() => navigate({ to: page.to, viewTransition: true })}
            >
              <HugeiconsIcon icon={page.icon} />
              <span className="flex-1">{page.label}</span>
              {page.to === current && <HugeiconsIcon icon={Tick02Icon} />}
            </GlassDropdownMenuItem>
          ))}
        </div>
      </MenuContent>
    </Menu>
  )
}
