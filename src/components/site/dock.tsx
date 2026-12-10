import { Home09Icon, InformationCircleIcon, MailOpen01Icon, Notification03Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { Link, useMatchRoute } from '@tanstack/react-router'

import { GlassLens } from '@/components/liquid-glass'

import { useDockHidden } from './dock-state'

const ITEMS = [
  { to: '/', label: 'Home', icon: Home09Icon },
  { to: '/details', label: 'Details', icon: InformationCircleIcon },
  { to: '/rsvp', label: 'RSVP', icon: MailOpen01Icon },
  { to: '/updates', label: 'Updates', icon: Notification03Icon },
] as const

/**
 * The site's menu, drawn the way iOS draws its tab bar: a capsule, 64 px tall, frosted, the
 * selected tab marked by a soft pill. Choose another tab and the pill travels there as a lens
 * of glass (the kit's GlassLens): it swells as it goes and bends the tabs it passes. Hold the
 * pill and drag along the bar to choose, as on an iPhone; letting go picks the tab under it.
 *
 * It sits in the page, never pinned: at the top of the inner pages and at the foot of every
 * page. iOS 26 Safari paints a solid band behind its status bar or toolbar whenever a fixed or
 * sticky element sits near that edge (hidden or not), and the site's look is the page rolling
 * under Safari's translucent bars. So nothing on the site is pinned.
 */
export function Dock({ where }: { where: 'top' | 'bottom' }) {
  const hidden = useDockHidden()
  const matchRoute = useMatchRoute()
  const active = ITEMS.find((item) => matchRoute({ to: item.to, fuzzy: item.to !== '/' }))?.to ?? null
  if (hidden) return null
  return (
    <nav aria-label={where === 'top' ? 'Main' : 'Main, again'} className={where === 'top' ? 'pt-safe px-4' : 'px-4 pt-10 pb-[calc(env(safe-area-inset-bottom)+2rem)]'}>
      <div className="mx-auto max-w-[26rem] rounded-full border border-white/80 bg-ivory/70 p-1.5 shadow-[inset_0_1px_0_rgb(255_255_255/0.9),0_6px_20px_-8px_rgb(22_50_79/0.32)] ring-1 ring-ink/[0.06] backdrop-blur-2xl backdrop-saturate-150">
        {/* The lens's contract: options are role="tab", the selected one holds the flat pill. */}
        <div role="tablist" aria-label="Pages" data-glass-host="" className="relative isolate grid grid-cols-4">
          <GlassLens value={active} />
          {ITEMS.map((item) => {
            const selected = item.to === active
            return (
              <Link
                key={item.to}
                to={item.to}
                viewTransition
                role="tab"
                aria-selected={selected}
                className={`relative flex h-[3.25rem] flex-col items-center justify-center gap-[3px] rounded-full text-[10.5px] font-medium tracking-[0.01em] transition-colors duration-300 select-none [[data-glass-moving]_&]:transition-none ${
                  selected ? 'text-french [[data-glass-traveling]_&]:text-ink-soft' : 'text-ink-soft'
                }`}
              >
                {selected && <span aria-hidden data-glass-highlight="" className="absolute inset-0 rounded-full bg-french/[0.1] [[data-glass-moving]_&]:opacity-0" />}
                <HugeiconsIcon icon={item.icon} strokeWidth={selected ? 2 : 1.7} className="relative z-20 size-[1.4rem]" />
                <span className="relative z-20">{item.label}</span>
              </Link>
            )
          })}
        </div>
      </div>
    </nav>
  )
}
