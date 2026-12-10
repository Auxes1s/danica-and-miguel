import { Home09Icon, InformationCircleIcon, MailOpen01Icon, Menu01Icon, Notification03Icon, Tick02Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { useMatchRoute, useNavigate } from '@tanstack/react-router'

import { GlassDropdownMenu, GlassDropdownMenuContent, GlassDropdownMenuItem, GlassDropdownMenuTrigger } from '@/components/liquid-glass/glass-dropdown-menu'

const PAGES = [
  { to: '/', label: 'Home', icon: Home09Icon },
  { to: '/details', label: 'Details', icon: InformationCircleIcon },
  { to: '/rsvp', label: 'RSVP', icon: MailOpen01Icon },
  { to: '/updates', label: 'Updates', icon: Notification03Icon },
] as const

/**
 * The site's menu: a small "Menu" pill at the top right of every page (in the hero on home) that
 * swells into a glass list of the pages, the current one ticked. The glass takes its tone from
 * what is behind it: dark over the blue hero, light over ivory.
 *
 * It sits in the page and scrolls away with it, never pinned: iOS 26 Safari paints a solid band
 * behind its status bar or toolbar whenever a fixed or sticky element sits near that edge, and
 * the site's look is the page rolling under Safari's translucent bars. A tap on the status bar
 * brings the guest back up to it.
 */
export function SiteMenu({ className = '' }: { className?: string }) {
  const navigate = useNavigate()
  const matchRoute = useMatchRoute()
  const current = PAGES.find((page) => matchRoute({ to: page.to, fuzzy: page.to !== '/' }))?.to
  return (
    <GlassDropdownMenu>
      <GlassDropdownMenuTrigger aria-label="Menu" className={`h-10 px-4 ${className}`}>
        <HugeiconsIcon icon={Menu01Icon} />
        Menu
      </GlassDropdownMenuTrigger>
      <GlassDropdownMenuContent align="end" className="min-w-44">
        {PAGES.map((page) => (
          <GlassDropdownMenuItem
            key={page.to}
            aria-current={page.to === current ? 'page' : undefined}
            className={page.to === current ? 'font-semibold' : ''}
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
