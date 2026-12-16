import tailwindcss from '@tailwindcss/vite'
import { tanstackStart } from '@tanstack/react-start/plugin/vite'
import viteReact from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

import { wedding } from './src/content/wedding.ts'

/**
 * The site is static: every page below is prerendered to HTML at build time, and GitHub Pages
 * serves the files. There is no server at runtime; the RSVP talks to Supabase from the browser
 * (src/lib/rsvp). A new page goes in this list.
 */
const PAGES = ['/', '/details', '/rsvp', '/updates']

/**
 * The browser bundle may only ever hold Supabase's *publishable* key. A secret key (or a legacy
 * service_role JWT) here would hand the whole database to anyone who opens the site: stop the
 * build instead.
 */
function assertPublishableKey(key: string | undefined) {
  if (!key) return
  if (key.startsWith('sb_secret_')) throw new Error('VITE_SUPABASE_PUBLISHABLE_KEY is a secret key. Use the publishable key (sb_publishable_…).')
  if (key.startsWith('eyJ')) {
    const payload = JSON.parse(Buffer.from(key.split('.')[1] ?? '', 'base64url').toString() || '{}')
    if (payload.role !== 'anon') throw new Error(`VITE_SUPABASE_PUBLISHABLE_KEY has role "${payload.role}". Only the anon/publishable key may be built into the site.`)
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  assertPublishableKey(env.VITE_SUPABASE_PUBLISHABLE_KEY ?? process.env.VITE_SUPABASE_PUBLISHABLE_KEY)
  // A shared-folder link would expose the album to guests. Accept only a file request.
  const requestUrl = wedding.rsvp.photoRequestUrl
  if (requestUrl && !/^https:\/\/(?:www\.)?dropbox\.com\/request\/[\w-]+\/?(?:[?#]\S*)?$/.test(requestUrl)) {
    throw new Error('Set wedding.rsvp.photoRequestUrl to the upload link copied from Dropbox File Requests (https://www.dropbox.com/request/…).')
  }

  return {
    // GitHub Pages serves a project site under /<repository>/. The deploy workflow sets
    // BASE_PATH=/miguel-danica/; locally the site lives at /.
    base: process.env.BASE_PATH ?? '/',
    server: {
      // Reachable from a phone on the same Wi-Fi: open http://<this-machine's-LAN-IP>:3000.
      host: true,
      port: 3000,
    },
    resolve: { tsconfigPaths: true },
    plugins: [
      tailwindcss(),
      tanstackStart({
        pages: PAGES.map((path) => ({ path })),
        // 404.html is the app's empty shell: GitHub Pages serves it for any address it doesn't
        // have, and the router renders the not-found page (or the right page, for an address
        // like /rsvp/ with a trailing slash) in the browser.
        // (The shell gets a path of its own: on "/" it would replace the home page, as the
        // prerenderer keeps one page per path.)
        spa: { enabled: true, maskPath: '/404', prerender: { outputPath: '/404', crawlLinks: false } },
        prerender: {
          enabled: true,
          crawlLinks: false,
          // /details is written as details.html, which GitHub Pages serves at /details
          // without a redirect to /details/. 404.html is the page Pages shows for unknown addresses.
          autoSubfolderIndex: false,
          failOnError: true,
        },
      }),
      viteReact(),
    ],
  }
})
