import { Link } from '@tanstack/react-router'

import { GlassButton } from '@/components/liquid-glass'

import { Glow } from './glow'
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
      <Glow light="ember" strength={0.45} className="-top-40 -right-40 -z-10 size-[30rem]" />
      <Glow light="wine" strength={0.7} className="-bottom-40 -left-48 -z-10 size-[30rem]" />
      <p className="text-eyebrow font-medium text-ivory-soft uppercase">Page not found</p>
      <h1 className="mt-3 font-serif text-display text-ivory">
        Wrong <em className="text-rose">turn.</em>
      </h1>
      <p className="mt-3 max-w-[30ch] text-lead text-ivory-soft">This page doesn’t exist, but the party does.</p>
      <div className="mt-8">
        <GlassButton asChild size="lg" material="tinted" className="bg-champagne text-night">
          <Link to="/">Back to the start</Link>
        </GlassButton>
      </div>
    </main>
  )
}
