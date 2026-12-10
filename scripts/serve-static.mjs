// Serves the built site the way GitHub Pages serves a project site, to check a production build
// on a phone-sized screenshot before pushing: under a base path, "/x" → x.html, "/x/" →
// x/index.html, anything else → 404.html with status 404.
//   BASE_PATH=/danica-and-miguel/ pnpm build && node scripts/serve-static.mjs dist/client /danica-and-miguel/ 4300
import { createServer } from 'node:http'
import { readFile, stat } from 'node:fs/promises'
import { extname, join, normalize } from 'node:path'
const [dir, base = '/', port = 4300] = process.argv.slice(2)
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain', '.ics': 'text/calendar' }
const isFile = async (p) => (await stat(p).catch(() => null))?.isFile()
createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x')
  if (!url.pathname.startsWith(base)) { res.writeHead(404); return res.end('outside base') }
  const rel = normalize(decodeURIComponent(url.pathname.slice(base.length))).replace(/^(\.\.[/\\])+/, '')
  const tries = rel === '' || rel.endsWith('/') ? [join(rel, 'index.html')] : extname(rel) ? [rel] : [rel + '.html', join(rel, 'index.html')]
  for (const t of tries) {
    const p = join(dir, t)
    if (await isFile(p)) { res.writeHead(200, { 'content-type': types[extname(p)] ?? 'application/octet-stream' }); return res.end(await readFile(p)) }
  }
  res.writeHead(404, { 'content-type': types['.html'] }); res.end(await readFile(join(dir, '404.html')).catch(() => 'not found'))
}).listen(Number(port), '127.0.0.1', () => console.log(`serving ${dir} at http://127.0.0.1:${port}${base}`))
