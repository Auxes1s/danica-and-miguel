import { HeadContent, Outlet, Scripts, createRootRoute, useMatchRoute } from '@tanstack/react-router'
import type { ReactNode } from 'react'

import { NotFound } from '@/components/site/not-found'
import { UpdatesNotifier } from '@/components/site/updates-notifier'
import { wedding } from '@/content/wedding'
import { formatLongDate } from '@/lib/format'

import geist from '@fontsource-variable/geist/files/geist-latin-wght-normal.woff2?url'
import serifItalic from '@fontsource/instrument-serif/files/instrument-serif-latin-400-italic.woff2?url'
import serif from '@fontsource/instrument-serif/files/instrument-serif-latin-400-normal.woff2?url'

import appCss from '../styles.css?url'

/** Where the site is served from: "/" locally, "/<repository>/" on GitHub Pages (BASE_PATH at build). */
const BASE = import.meta.env.BASE_URL
/** The picture a chat shows with a shared link. Apps want its whole address, which the deploy knows (VITE_SITE_URL). */
const PREVIEW = `${import.meta.env.VITE_SITE_URL ?? BASE}link-preview.jpg`
const TITLE = `${wedding.couple.first} & ${wedding.couple.second}`

/**
 * Content Security Policy. GitHub Pages can't send headers, so it travels as a <meta>. Scripts,
 * styles, fonts and images come from the site itself; the only place the page may talk to is
 * the site and the couple's Supabase project. Inline scripts stay allowed: the prerendered
 * pages carry their hydration data inline. Production only (Vite's dev server injects its own).
 */
const SUPABASE_ORIGIN = import.meta.env.VITE_SUPABASE_URL ? new URL(import.meta.env.VITE_SUPABASE_URL).origin : ''
const CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  `connect-src 'self'${SUPABASE_ORIGIN ? ` ${SUPABASE_ORIGIN}` : ''}`,
  "worker-src 'self' blob:",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ')

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      ...(import.meta.env.PROD ? [{ httpEquiv: 'Content-Security-Policy', content: CSP }] : []),
      // No maximum-scale: guests must be able to zoom.
      { name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' },
      { title: TITLE },
      { name: 'description', content: `The wedding of ${TITLE}: RSVP, details and updates.` },
      // A private occasion: kept out of search engines. (On a project page robots.txt can't help:
      // crawlers only read it at the root of the domain.)
      { name: 'robots', content: 'noindex, nofollow' },
      { name: 'referrer', content: 'strict-origin-when-cross-origin' },
      { name: 'color-scheme', content: 'light' },
      // Added to the Home Screen, it opens like an app: full screen, its own name.
      { name: 'mobile-web-app-capable', content: 'yes' },
      { name: 'apple-mobile-web-app-capable', content: 'yes' },
      { name: 'apple-mobile-web-app-title', content: 'DM' },
      { name: 'apple-mobile-web-app-status-bar-style', content: 'default' },
      { property: 'og:title', content: TITLE },
      { property: 'og:description', content: 'RSVP, details and updates.' },
      { property: 'og:type', content: 'website' },
      { property: 'og:image', content: PREVIEW },
      { property: 'og:image:type', content: 'image/jpeg' },
      { property: 'og:image:width', content: '1200' },
      { property: 'og:image:height', content: '630' },
      { property: 'og:image:alt', content: `${TITLE}, ${formatLongDate(wedding.startsAt)}: the couple drawn in fairy lights` },
      { name: 'twitter:card', content: 'summary_large_image' },
    ],
    links: [
      { rel: 'stylesheet', href: appCss },
      // The three fonts every page opens with, asked for at once: otherwise the browser finds them
      // only after it has read the stylesheet, and the names change shape as they arrive.
      ...[serif, serifItalic, geist].map((href) => ({ rel: 'preload', as: 'font', type: 'font/woff2', href, crossOrigin: 'anonymous' as const })),
      { rel: 'icon', type: 'image/svg+xml', href: `${BASE}icon.svg` },
      { rel: 'apple-touch-icon', href: `${BASE}apple-touch-icon.png` },
      { rel: 'manifest', href: `${BASE}manifest.webmanifest` },
    ],
  }),
  shellComponent: RootDocument,
  component: RootLayout,
  notFoundComponent: NotFound,
})

function RootDocument({ children }: { children: ReactNode }) {
  // The home page opens on its French Blue hero: the page behind starts blue (see Home).
  const home = !!useMatchRoute()({ to: '/' })
  return (
    <html lang="en" data-theme="light" data-top={home ? 'blue' : undefined}>
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  )
}

function RootLayout() {
  return (
    <>
      {/* As wide as the window: each page sets its own content in `wrap` or `panel` (styles.css). */}
      <Outlet />
      <UpdatesNotifier />
    </>
  )
}
