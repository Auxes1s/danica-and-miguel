import { Link } from '@tanstack/react-router'

import { GlassButton } from '@/components/liquid-glass'

import { useMounted } from './use-mounted'

/**
 * Any address the site doesn't have. GitHub Pages answers those with 404.html, the app's empty
 * shell; this renders in the browser only, after the shell has hydrated as it was served.
 */
export function NotFound() {
  const mounted = useMounted()
  if (!mounted) return null
  return (
    <main className="pt-safe pb-dock relative isolate flex min-h-dvh flex-col justify-center overflow-hidden px-5">
      <span aria-hidden className="absolute -top-24 -right-24 -z-10 size-80 rounded-full bg-apricot" />
      <span aria-hidden className="absolute -bottom-16 -left-20 -z-10 size-64 rounded-full bg-sage" />
      <p className="text-eyebrow font-medium text-ink-soft uppercase">Page not found</p>
      <h1 className="mt-3 font-serif text-display text-ink">
        Wrong <em className="text-terracotta">turn.</em>
      </h1>
      <p className="mt-3 max-w-[30ch] text-lead text-ink-soft">This page doesn’t exist, but the party does.</p>
      <div className="mt-8">
        <GlassButton asChild size="lg" material="tinted" className="bg-wine text-paper">
          <Link to="/">Back to the start</Link>
        </GlassButton>
      </div>
    </main>
  )
}
