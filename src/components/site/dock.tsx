import { Home09Icon, InformationCircleIcon, MailOpen01Icon, Notification03Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { Link, useMatchRoute } from '@tanstack/react-router'

import { GlassLens } from '@/components/liquid-glass'

import { useDockHidden } from './dock-state'
import { useScrolled } from './use-scrolled'

const ITEMS = [
  { to: '/', label: 'Home', icon: Home09Icon },
  { to: '/details', label: 'Details', icon: InformationCircleIcon },
  { to: '/rsvp', label: 'RSVP', icon: MailOpen01Icon },
  { to: '/updates', label: 'Updates', icon: Notification03Icon },
] as const

/**
 * The tab bar, drawn the way iOS draws its own: a floating capsule across the bottom of the
 * screen, 64 px tall, the page frosted behind it, and the selected tab marked by a soft pill.
 * Choose another tab and the pill travels there as a lens of glass (the kit's GlassLens): it
 * swells as it goes and bends the tabs it passes. Hold the pill and drag along the bar to
 * choose, as on an iPhone; letting go picks the tab under it.
 *
 * The capsule is CSS material (backdrop blur), not the kit's glass: a fixed bar of glass would
 * take a new picture of the page on every frame of a scroll, the dearest thing glass does on a
 * phone. The lens is glass only while it moves; at rest it is the flat pill, and costs nothing.
 */
export function Dock() {
  const hidden = useDockHidden()
  const matchRoute = useMatchRoute()
  const active = ITEMS.find((item) => matchRoute({ to: item.to, fuzzy: item.to !== '/' }))?.to ?? null
  // On the home page the bar waits below the screen until the guest scrolls: the first screen
  // is the hero alone (and Safari's own toolbar is there). It slides up on the first scroll and
  // tucks away again back at the top. Inner pages show it at once. (Prerendered hidden on home.)
  //
  // It floats: nothing of it, its shadow included, comes within 12 px of the bottom edge. iOS 26
  // Safari paints a solid band under its toolbar when a pinned element sits on that edge;
  // with none there, the page rolls under the toolbar, softly blurred.
  const scrolled = useScrolled(24)
  const shown = active !== '/' || scrolled
  if (hidden) return null
  return (
    <nav
      aria-label="Main"
      inert={!shown}
      className={`pointer-events-none fixed inset-x-4 bottom-(--dock-gap) z-40 transition-[translate,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-opacity ${
        shown ? '' : 'translate-y-[calc(100%+var(--dock-gap)+1rem)] opacity-0 motion-reduce:translate-y-0'
      }`}
    >
      <div className="pointer-events-auto mx-auto max-w-[26rem] rounded-full border border-white/80 bg-ivory/70 p-1.5 shadow-[inset_0_1px_0_rgb(255_255_255/0.9),0_6px_20px_-8px_rgb(22_50_79/0.32)] ring-1 ring-ink/[0.06] backdrop-blur-2xl backdrop-saturate-150">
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
