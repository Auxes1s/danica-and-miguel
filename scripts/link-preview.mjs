/**
 * Draws public/link-preview.jpg, the picture a chat shows with a shared link (1200×630): the home
 * page's hero without its buttons, the days left (they would go stale) and any [placeholder].
 *
 *   pnpm build && node scripts/serve-static.mjs dist/client / 4300 &
 *   node scripts/link-preview.mjs http://localhost:4300/
 *
 * Needs Playwright with a Chromium: like shot.mjs's browser, it is not one of the site's packages.
 */
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const { chromium } = createRequire(import.meta.url)('playwright')
const out = fileURLToPath(new URL('../public/link-preview.jpg', import.meta.url))
const size = { width: 1200, height: 630 }

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const page = await browser.newPage({ viewport: size })
await page.goto(process.argv[2] ?? 'http://localhost:3000/')
await page.waitForTimeout(4500) // the lights come on
await page.evaluate(() => {
  const hero = document.querySelector('section[aria-labelledby=names]')
  hero.style.minHeight = '630px'
  hero.style.paddingBottom = '0'
  hero.nextElementSibling.style.display = 'none'
  hero.querySelector('a[href*=rsvp]').parentElement.parentElement.style.display = 'none'
  hero.querySelector('div.flex-1').style.paddingBottom = '14px'
  for (const p of hero.querySelectorAll('p')) {
    if (/days? to go/i.test(p.textContent)) p.style.visibility = 'hidden'
    if (p.textContent.startsWith('[')) p.style.display = 'none'
  }
})
await page.waitForTimeout(800)
await page.screenshot({ path: out, type: 'jpeg', quality: 88 })
await browser.close()
console.log(`✓ ${out}`)
