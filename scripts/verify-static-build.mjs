#!/usr/bin/env node
// Runs after `vite build`: fails the build (and so the deploy) when the static site is not what
// GitHub Pages needs, or when something secret made it into the files that ship.
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'

const OUT = 'dist/client'
/** Every prerendered page, plus 404.html (the shell Pages serves for unknown addresses). */
const PAGES = ['index.html', 'details.html', 'rsvp.html', 'updates.html', '404.html']
/** Must never ship: a Supabase secret key, or a JWT that claims the service role. */
const SECRETS = [/sb_secret_[A-Za-z0-9_-]+/, /"role"\s*:\s*"service_role"/]

const problems = []

for (const page of PAGES) {
  let html = ''
  try {
    html = readFileSync(join(OUT, page), 'utf8')
  } catch {
    problems.push(`missing ${OUT}/${page}`)
    continue
  }
  if (!html.includes('<title>')) problems.push(`${page} has no <title>`)
  if (page !== '404.html' && !html.includes('</main>')) problems.push(`${page} has no prerendered content`)
  if (!html.includes('link-preview.jpg')) problems.push(`${page} has no link preview image`)
  if (!html.includes('noindex')) problems.push(`${page} is missing the noindex robots tag`)
}

try {
  statSync(join(OUT, 'link-preview.jpg'))
} catch {
  problems.push('missing link-preview.jpg')
}

const walk = (dir) => readdirSync(dir).flatMap((name) => (statSync(join(dir, name)).isDirectory() ? walk(join(dir, name)) : [join(dir, name)]))
for (const file of walk(OUT).filter((f) => /\.(html|js|css|json|webmanifest|txt)$/.test(f))) {
  const text = readFileSync(file, 'utf8')
  // JWTs in the bundle: decode their payload and refuse a service role.
  for (const jwt of text.match(/eyJ[A-Za-z0-9_-]+\.eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/g) ?? []) {
    try {
      if (JSON.parse(Buffer.from(jwt.split('.')[1], 'base64url').toString()).role === 'service_role') problems.push(`${file} contains a service_role key`)
    } catch {}
  }
  for (const pattern of SECRETS) if (pattern.test(text)) problems.push(`${file} matches ${pattern}`)
}

if (problems.length) {
  console.error(`✗ Static build check failed:\n  ${problems.join('\n  ')}`)
  process.exit(1)
}
console.log(`✓ Static build: ${PAGES.length} pages, no secrets`)
