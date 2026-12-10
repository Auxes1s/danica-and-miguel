#!/usr/bin/env node
// Keeps the vendored Liquid Glass kit byte-identical to upstream at the commit pinned in
// liquid-glass.lock.json. The kit's own rule: its files are copied verbatim, never edited.
//
//   pnpm kit:verify          fail if a copied folder differs from upstream at the pin, or if the
//                            UI SDK versions in package.json differ from the ones upstream pins
//   pnpm kit:sync [ref]      replace the copied folders with upstream at `ref` (a commit, branch
//                            or tag; default: the pin) and move the pin there
import { execFileSync } from 'node:child_process'
import { cpSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, relative } from 'node:path'

const LOCK = 'liquid-glass.lock.json'
const UI_SDK = ['@ui-sdk/core', '@ui-sdk/react']

const lock = JSON.parse(readFileSync(LOCK, 'utf8'))
const [command = 'verify', ref = lock.commit] = process.argv.slice(2)

const git = (cwd, ...args) => execFileSync('git', args, { cwd, stdio: ['ignore', 'pipe', 'pipe'] }).toString().trim()

/** Upstream at `ref`, checked out into a temporary folder. */
function checkout(at) {
  const dir = mkdtempSync(join(tmpdir(), 'liquid-glass-'))
  git(dir, 'init', '-q')
  git(dir, 'remote', 'add', 'origin', lock.repo)
  git(dir, 'fetch', '-q', '--depth', '1', 'origin', at)
  git(dir, 'checkout', '-q', 'FETCH_HEAD')
  return { dir, commit: git(dir, 'rev-parse', 'HEAD') }
}

/** Every file under `root`, as paths relative to it. */
function files(root) {
  if (!existsSync(root)) return []
  const out = []
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      const path = join(dir, name)
      if (statSync(path).isDirectory()) walk(path)
      else out.push(relative(root, path))
    }
  }
  walk(root)
  return out.sort()
}

/** Differences between two folders: missing, extra and changed files. */
function compare(upstream, local) {
  const a = files(upstream)
  const b = files(local)
  const problems = []
  for (const f of a) if (!b.includes(f)) problems.push(`missing  ${f}`)
  for (const f of b) if (!a.includes(f)) problems.push(`extra    ${f}`)
  for (const f of a) if (b.includes(f) && !readFileSync(join(upstream, f)).equals(readFileSync(join(local, f)))) problems.push(`changed  ${f}`)
  return problems
}

/** The UI SDK versions upstream pins, and ours. */
function uiSdk(upstreamDir) {
  const theirs = JSON.parse(readFileSync(join(upstreamDir, 'package.json'), 'utf8')).dependencies ?? {}
  const ours = JSON.parse(readFileSync('package.json', 'utf8')).dependencies ?? {}
  return UI_SDK.map((name) => ({ name, theirs: theirs[name], ours: ours[name] }))
}

const { dir, commit } = checkout(ref)
try {
  if (command === 'verify') {
    let failed = false
    for (const { from, to } of lock.copies) {
      const problems = compare(join(dir, from), to)
      if (problems.length) {
        failed = true
        console.error(`✗ ${to} differs from upstream ${from} at ${commit.slice(0, 7)}:\n  ${problems.join('\n  ')}`)
      } else console.log(`✓ ${to} matches upstream at ${commit.slice(0, 7)}`)
    }
    for (const { name, theirs, ours } of uiSdk(dir)) {
      if (theirs !== ours) {
        failed = true
        console.error(`✗ ${name}: package.json has ${ours}, upstream pins ${theirs} (keep them identical, no caret)`)
      } else console.log(`✓ ${name} ${ours}`)
    }
    process.exitCode = failed ? 1 : 0
  } else if (command === 'sync') {
    for (const { from, to } of lock.copies) {
      rmSync(to, { recursive: true, force: true })
      cpSync(join(dir, from), to, { recursive: true })
      console.log(`↻ ${to} ← upstream ${from} at ${commit.slice(0, 7)}`)
    }
    writeFileSync(LOCK, `${JSON.stringify({ ...lock, commit }, null, 2)}\n`)
    console.log(`Pinned ${commit}.`)
    for (const { name, theirs, ours } of uiSdk(dir)) {
      if (theirs !== ours) console.log(`! Set ${name} to exactly "${theirs}" in package.json (now ${ours}), then pnpm install.`)
    }
    console.log('Read the upstream changelog before shipping: https://liquidglass.onemorethink.dev/changelog')
  } else {
    console.error(`Unknown command "${command}". Use verify or sync [ref].`)
    process.exitCode = 1
  }
} finally {
  rmSync(dir, { recursive: true, force: true })
}
