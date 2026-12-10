import { useLocation, useRouter } from '@tanstack/react-router'
import { useEffect } from 'react'

import { toast } from '@/components/liquid-glass/glass-toast'
import { updates } from '@/content/updates'
import { hasVisitedUpdates, unseenUpdateIds } from '@/lib/seen'

const SHOWN = 'md:updates-toast'

/**
 * Tells a returning guest, once per visit, that there is news since they last looked: a toast,
 * news that asks nothing, with a way to read it. First-time visitors aren't told: to them
 * everything is new, and the page itself is the news.
 */
export function UpdatesNotifier() {
  const router = useRouter()
  const pathname = useLocation({ select: (l) => l.pathname })
  useEffect(() => {
    if (pathname.endsWith('/updates')) return
    try {
      if (sessionStorage.getItem(SHOWN) || !hasVisitedUpdates()) return
      sessionStorage.setItem(SHOWN, '1')
    } catch {
      return
    }
    const fresh = updates.filter((u) => unseenUpdateIds().has(u.id))
    if (!fresh.length) return
    const id = setTimeout(() => {
      toast(fresh.length === 1 ? 'New update' : `${fresh.length} new updates`, {
        description: fresh[0].title,
        action: { label: 'Read', onAction: () => router.navigate({ to: '/updates' }) },
      })
    }, 1200)
    return () => clearTimeout(id)
  }, [pathname, router])
  return null
}
