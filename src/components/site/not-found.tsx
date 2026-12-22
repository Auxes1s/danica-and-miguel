import { Link } from '@tanstack/react-router'

import { GlassButton } from '@/components/liquid-glass'

import { Garland } from './fairy-lights'
import { MORE_LIGHTS } from './page-header'
import { useMounted } from './use-mounted'
import { WildflowerSprig } from './wildflower-sprig'

/**
 * Any address the site doesn't have. GitHub Pages answers those with 404.html, the app's empty
 * shell; this renders in the browser only, after the shell has hydrated as it was served.
 */
export function NotFound() {
  const mounted = useMounted()
  if (!mounted) return null
  return (
    <main className="relative isolate flex min-h-dvh flex-col justify-center overflow-hidden">
      <Garland more={MORE_LIGHTS} hanging className="-top-1 -left-4 -z-10 h-20 w-[calc(100%+2rem)]" sag={0.45} count={15} />
      <WildflowerSprig width={96} className="-right-4 bottom-12 -z-10 -scale-x-100 opacity-65 lg:right-6" />
      <div className="wrap px-5 md:px-0 md:text-center">
        <p className="text-eyebrow font-medium text-olive uppercase">Page not found</p>
        <h1 className="mt-3 font-serif text-display text-french">
          Wrong <em className="text-ink">turn.</em>
        </h1>
        <p className="mt-3 max-w-[30ch] md:mx-auto md:max-w-none text-lead text-ink-soft">This page doesn’t exist, but the party does.</p>
        <div className="mt-8">
          <GlassButton asChild size="lg" material="tinted" className="bg-french text-ivory">
            <Link to="/">Back to the start</Link>
          </GlassButton>
        </div>
      </div>
    </main>
  )
}
