import { Home09Icon, InformationCircleIcon, MailOpen01Icon, Notification03Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { Link } from '@tanstack/react-router'

import { GlassButtonGroup, GlassButtonGroupItem } from '@/components/liquid-glass'

import { useDockHidden } from './dock-state'

const ITEMS = [
  { to: '/', label: 'Home', icon: Home09Icon },
  { to: '/details', label: 'Details', icon: InformationCircleIcon },
  { to: '/rsvp', label: 'RSVP', icon: MailOpen01Icon },
  { to: '/updates', label: 'Updates', icon: Notification03Icon },
] as const

/**
 * The floating tab bar: one body of glass at the bottom of the screen, where the thumb is.
 * Links, so it is a real navigation (a toolbar of links: one tab stop, arrow keys between them).
 *
 * Tinted, not clear: a fixed bar of clear glass takes a new picture of the page on every frame
 * of a scroll, the dearest thing the glass can do on a phone. To try clear glass on real
 * phones, set CLEAR to true and scroll a long page on a mid-range Android.
 */
const CLEAR = false

export function Dock() {
  const hidden = useDockHidden()
  if (hidden) return null
  return (
    <nav aria-label="Main" className="enter pointer-events-none fixed inset-x-0 bottom-(--dock-gap) z-40 flex justify-center px-4">
      <GlassButtonGroup
        aria-label="Pages"
        size="lg"
        material={CLEAR ? 'clear' : 'tinted'}
        className={CLEAR ? 'pointer-events-auto' : 'pointer-events-auto bg-night-3 text-ivory'}
      >
        {ITEMS.map((item) => (
          <GlassButtonGroupItem
            key={item.to}
            asChild
            className="min-w-[4.25rem] flex-col !gap-0.5 !px-3 !text-[11px] font-medium tracking-wide text-ivory-soft data-[status=active]:font-semibold data-[status=active]:text-champagne"
          >
            <Link to={item.to} viewTransition>
              <HugeiconsIcon icon={item.icon} strokeWidth={1.8} />
              <span>{item.label}</span>
            </Link>
          </GlassButtonGroupItem>
        ))}
      </GlassButtonGroup>
    </nav>
  )
}
