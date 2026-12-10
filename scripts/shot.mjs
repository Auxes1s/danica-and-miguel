#!/usr/bin/env node
// Phone screenshots of the running site, through Chrome DevTools (device emulation, real WebGL
// through SwiftShader, so the glass draws). Run `pnpm dev` first, then for example:
//
//   node scripts/shot.mjs http://127.0.0.1:3000/ /tmp/home.png --wait 4000
//   node scripts/shot.mjs http://127.0.0.1:3000/ /tmp/home.png --eval "scrollTo(0, 900)" --pause 900 --snap /tmp/mid.png
//   node scripts/shot.mjs http://127.0.0.1:3000/rsvp /tmp/r.png --clicktext "aside button|SAMPLE23" --pause 1500 --log
//
// Options: --w 390 --h 844 --dpr 2 (an iPhone; --desktop for no phone emulation), --wait ms
// before the steps, --full (whole page; scroll-driven reveals stay hidden below the fold).
// Steps, run in order: --click "css", --clicktext "css|text" (prefix the text with * for all
// matches), --type "css=text", --focus "css", --key End, --eval "js", --pause ms,
// --snap path (a screenshot mid-way). --log prints console messages and exceptions.
// Chrome: CHROME=/path/to/chrome, else the macOS default location.
import { spawn } from 'node:child_process'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const [url, out, ...rest] = process.argv.slice(2)
const opt = { mobile: undefined, w: 390, h: 844, dpr: 2, wait: 2500, full: false, scrollTo: 0, steps: [], log: false }
for (let i = 0; i < rest.length; i++) {
  const k = rest[i].replace(/^--/, '')
  if (k === 'full' || k === 'log') opt[k] = true
  else if (k === 'click' || k === 'type' || k === 'eval' || k === 'pause' || k === 'snap' || k === 'clicktext' || k === 'key' || k === 'focus') opt.steps.push([k, rest[++i]])
  else if (k === 'desktop') opt.mobile = false
  else opt[k] = Number.isNaN(Number(rest[i + 1])) ? rest[++i] : Number(rest[++i])
}

const port = 9300 + Math.floor(Math.random() * 500)
const chrome = spawn(process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', [
  '--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), 'shot-'))}`,
  '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars', '--no-first-run', '--no-default-browser-check', 'about:blank',
], { stdio: 'ignore' })

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
let ws
for (let i = 0; i < 50; i++) {
  try {
    const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()
    const page = list.find((t) => t.type === 'page')
    if (page) { ws = new WebSocket(page.webSocketDebuggerUrl); break }
  } catch {}
  await sleep(150)
}
await new Promise((r) => ws.addEventListener('open', r, { once: true }))
let id = 0
const pending = new Map()
const logs = []
ws.addEventListener('message', (e) => {
  const m = JSON.parse(e.data)
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id) }
  if (m.method === 'Runtime.consoleAPICalled') logs.push(`[console.${m.params.type}] ${m.params.args.map((a) => a.value ?? a.description ?? '').join(' ')}`)
  if (m.method === 'Runtime.exceptionThrown') logs.push(`[exception] ${m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text}`)
  if (m.method === 'Log.entryAdded') logs.push(`[${m.params.entry.level}] ${m.params.entry.text} ${m.params.entry.url ?? ''}`)
})
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })) })
const evaluate = async (expression) => (await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })).result?.result?.value

await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable')
await send('Emulation.setDeviceMetricsOverride', { width: opt.w, height: opt.h, deviceScaleFactor: opt.dpr, mobile: opt.mobile ?? opt.w < 700 })
if (opt.mobile ?? opt.w < 700) {
  await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 })
  await send('Emulation.setUserAgentOverride', { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' })
}
await send('Page.navigate', { url })
await sleep(opt.wait)
for (const [kind, arg] of opt.steps) {
  if (kind === 'click') logs.push(`click ${arg}: ${await evaluate(`(() => { const el = document.querySelector(${JSON.stringify(arg)}); if (!el) return 'NOT FOUND'; el.click(); return 'ok' })()`)}`)
  if (kind === 'type') {
    const [sel, text] = arg.split(/=(.*)/s)
    await evaluate(`document.querySelector(${JSON.stringify(sel)})?.focus()`)
    await send('Input.insertText', { text })
  }
  if (kind === 'eval') logs.push(`eval: ${JSON.stringify(await evaluate(arg))}`)
  if (kind === 'pause') await sleep(Number(arg))
  if (kind === 'clicktext') {
    // "selector|text": click the element matching selector whose text includes text (all of them with "*" prefix on text)
    const [sel, text] = arg.split('|')
    const all = text.startsWith('*')
    logs.push(`clicktext ${arg}: ${await evaluate(`(() => { const t = ${JSON.stringify(all ? text.slice(1) : text)}; const els = [...document.querySelectorAll(${JSON.stringify(sel)})].filter(e => e.textContent.includes(t)); if (!els.length) return 'NOT FOUND'; (${all} ? els : [els[0]]).forEach(e => e.click()); return els.length })()`)}`)
  }
  if (kind === 'focus') logs.push(`focus ${arg}: ${await evaluate(`(() => { const el = document.querySelector(${JSON.stringify(arg)}); if (!el) return 'NOT FOUND'; el.focus(); return document.activeElement === el })()`)}`)
  if (kind === 'key') {
    const codes = { End: 35, Home: 36, Enter: 13, ArrowRight: 39 }
    for (const type of ['keyDown', 'keyUp']) await send('Input.dispatchKeyEvent', { type, key: arg, code: arg, windowsVirtualKeyCode: codes[arg] ?? 0 })
    logs.push(`key ${arg}`)
  }
  if (kind === 'snap') {
    const s = await send('Page.captureScreenshot', { format: 'png' })
    writeFileSync(arg, Buffer.from(s.result.data, 'base64'))
    logs.push(`snap ${arg}`)
  }
  await sleep(700)
}
if (opt.scrollTo) { await evaluate(`window.scrollTo(0, ${opt.scrollTo})`); await sleep(900) }
let shotParams = { format: 'png' }
if (opt.full) {
  // Keep the phone's viewport (so svh/dvh stay a phone's) and capture past it.
  const h = await evaluate('document.documentElement.scrollHeight')
  shotParams = { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width: opt.w, height: h, scale: 1 } }
}
const shot = await send('Page.captureScreenshot', shotParams)
writeFileSync(out, Buffer.from(shot.result.data, 'base64'))
if (opt.log || logs.length) console.log(logs.join('\n'))
console.log(`saved ${out}`)
ws.close(); chrome.kill()
process.exit(0)
