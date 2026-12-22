import { useLocation, useRouter } from '@tanstack/react-router'
import { Suspense, lazy, useEffect, useState } from 'react'

import { updates } from '@/content/updates'
import { hasVisitedUpdates, unseenUpdateIds } from '@/lib/seen'

// Fetched only when there is a toast to show, which is rare: no page waits for it.
const loadToasts = () => import('@/components/liquid-glass/glass-toast')
const GlassToaster = lazy(() => loadToasts().then((m) => ({ default: m.GlassToaster })))

const SHOWN = 'md:updates-toast'

/**
 * Tells a returning guest, once per visit, that there is news since they last looked: a toast,
 * news that asks nothing, with a way to read it. First-time visitors aren't told: to them
 * everything is new, and the page itself is the news.
 *
 * The toaster mounts only when there is a toast to show: its stack is a fixed element at the
 * top of the screen, and iOS 26 Safari paints a solid band behind its status bar while one is there.
 */
export function UpdatesNotifier() {
  const router = useRouter()
  const pathname = useLocation({ select: (l) => l.pathname })
  const [toasting, setToasting] = useState(false)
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
    setToasting(true)
    const id = setTimeout(async () => {
      const { toast } = await loadToasts()
      toast(fresh.length === 1 ? 'New update' : `${fresh.length} new updates`, {
        description: fresh[0].title,
        action: { label: 'Read', onAction: () => router.navigate({ to: '/updates' }) },
      })
    }, 1200)
    return () => clearTimeout(id)
  }, [pathname, router])
  // Toasts stand at the top on a phone, clear of the thumb.
  return toasting ? (
    <Suspense fallback={null}>
      <GlassToaster side="top" align="center" aria-label="Notifications" />
    </Suspense>
  ) : null
}
