import { HeadContent, Outlet, Scripts, createRootRoute } from '@tanstack/react-router'
import type { ReactNode } from 'react'

import { GlassToaster } from '@/components/liquid-glass/glass-toast'
import { Dock } from '@/components/site/dock'
import { NotFound } from '@/components/site/not-found'
import { UpdatesNotifier } from '@/components/site/updates-notifier'
import { wedding } from '@/content/wedding'

import appCss from '../styles.css?url'

/** Where the site is served from: "/" locally, "/miguel-danica/" on GitHub Pages (BASE_PATH at build). */
const BASE = import.meta.env.BASE_URL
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
      { name: 'theme-color', content: '#140b0e' },
      { name: 'color-scheme', content: 'dark' },
      // Added to the Home Screen, it opens like an app: full screen, its own name.
      { name: 'mobile-web-app-capable', content: 'yes' },
      { name: 'apple-mobile-web-app-capable', content: 'yes' },
      { name: 'apple-mobile-web-app-title', content: 'M & D' },
      // The page runs under the status bar (pt-safe keeps content clear of it).
      { name: 'apple-mobile-web-app-status-bar-style', content: 'black-translucent' },
      { property: 'og:title', content: TITLE },
      { property: 'og:description', content: 'RSVP, details and updates.' },
      { property: 'og:type', content: 'website' },
    ],
    links: [
      { rel: 'stylesheet', href: appCss },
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
  return (
    <html lang="en" data-theme="dark">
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
      {/* A phone's width, centred: the site is made for phones, and a desktop sees the same column. */}
      <div className="mx-auto w-full max-w-[30rem]">
        <Outlet />
      </div>
      <Dock />
      {/* Toasts stand at the top on a phone, clear of the tab bar and the thumb. */}
      <GlassToaster side="top" align="center" aria-label="Notifications" />
      <UpdatesNotifier />
    </>
  )
}
