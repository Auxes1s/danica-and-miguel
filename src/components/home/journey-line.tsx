import { useId, useLayoutEffect, useRef, useState } from 'react'

import { GREENS_ON_BLUE } from '@/lib/palette'

type Point = { x: number; y: number }
type Box = { top: number; bottom: number; left: number; right: number }
type Garland = Point & { element: SVGSVGElement }
/** `lean` turns the stem away from straight down, in degrees (positive: to the right). `pull`
 *  and `push` are how far the handles into and out of it reach, as a share of that curve's drop. */
type Crest = Point & { lean?: number; pull?: number; push?: number }
type Sample = Point & { length: number }
type Sprout = { flip: boolean; size?: number; turn?: number; bud?: boolean; tendril?: boolean; pale?: boolean }
type Bloom = Point & Sprout
type Span = [top: number, bottom: number]
type Slice = { top: number; bottom: number; foreground: boolean }
type Stop = [y: number, color: string, opacity: number]
type Layout = {
  width: number
  height: number
  calendar: Box
  story: Box
  chapters: Box[]
  words: Box
  photos?: Box
  dress: Box
  place: Box
  arch: Box
  closing: Box
  garlands: [Garland, Garland, Garland]
}

const LEAF = 'M0 0C4-8 15-10 25-3C18 4 8 5 0 0Z'
const SPARK = 'M0-11Q1-1 9 0Q1 1 0 11Q-1 1-9 0Q-1-1 0-11Z'
const GARLAND_GROWTH = 76
// About 80ms behind a steady drag. Bound the trail on flings so the tip stays in view.
const CHASE = 26
const SAMPLES = 24
// The handles of the long S under the word cloud: longer rounds its two bends.
const SWEEP = 0.78
const MAX_SLICE = 700
const BLOOM_PAD = 44
const clamp = (value: number) => Math.max(0, Math.min(1, value))

/**
 * One flowing stem through the crests of its sways. The stem runs straight down at each crest
 * (unless the crest leans), so neighbouring curves always share a direction and none can kink.
 * Shares of at most 1 keep every curve running downhill.
 */
function growStem(crests: Crest[]) {
  const commands = [`M ${crests[0].x} ${crests[0].y}`]
  const samples: Sample[] = [{ ...crests[0], length: 0 }]
  for (let i = 1; i < crests.length; i++) {
    const from = crests[i - 1]
    const to = crests[i]
    const drop = to.y - from.y
    const handle = (lean = 0, share = 0.42) => {
      const reach = drop * share
      return { x: reach * Math.tan((lean * Math.PI) / 180), y: reach }
    }
    const out = handle(from.lean, from.push)
    const into = handle(to.lean, to.pull)
    const c1 = { x: from.x + out.x, y: from.y + out.y }
    const c2 = { x: to.x - into.x, y: to.y - into.y }
    commands.push(`C ${c1.x} ${c1.y} ${c2.x} ${c2.y} ${to.x} ${to.y}`)

    // The light at the tip uses these coordinates directly, without querying SVG geometry on scroll.
    for (let j = 1; j <= SAMPLES; j++) {
      const t = j / SAMPLES
      const u = 1 - t
      const a = u * u * u
      const b = 3 * u * u * t
      const c = 3 * u * t * t
      const d = t * t * t
      const x = a * from.x + b * c1.x + c * c2.x + d * to.x
      const y = a * from.y + b * c1.y + c * c2.y + d * to.y
      const last = samples[samples.length - 1]
      samples.push({ x, y, length: last.length + Math.hypot(x - last.x, y - last.y) })
    }
  }
  return { path: commands.join(' '), samples }
}

/** Where the stem is at a height, or at a distance along it: both only ever increase. */
function stemAt(samples: Sample[], key: 'y' | 'length', value: number): Sample {
  let first = 0
  let last = samples.length - 1
  if (value <= samples[first][key]) return samples[first]
  if (value >= samples[last][key]) return samples[last]
  while (last - first > 1) {
    const middle = (first + last) >> 1
    if (samples[middle][key] <= value) first = middle
    else last = middle
  }
  const a = samples[first]
  const b = samples[last]
  const t = (value - a[key]) / (b[key] - a[key] || 1)
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, length: a.length + (b.length - a.length) * t }
}

/**
 * The vine sways down the page from crest to crest. Where it winds around a card it changes
 * depth only at its outer crests, clear of the card's edge, so the swap is never seen.
 */
function drawJourney({ width, height, calendar, story, chapters, words, photos, dress, place, arch, closing, garlands }: Layout) {
  // Just outside the cards, which run almost to the edges of a phone and stand in a column on a
  // wider window.
  const left = Math.max(11, words.left - 18)
  const right = Math.min(width - 11, words.right + 18)
  // From 48rem up the chapters stand to either side of the vine, which runs down the middle.
  const split = chapters.length > 1 && Math.abs(chapters[1].left - chapters[0].left) > 40
  const [wordsTie, archTie, end] = garlands
  const start = { x: width * 0.55, y: 22 }
  const crests: Crest[] = [{ ...start, lean: -82, push: 0.12 }]
  const sprouts: (Sprout & { y: number })[] = []
  const front: Span[] = []
  const add = (x: number, y: number, shape?: Omit<Crest, 'x' | 'y'>) => crests.push({ x, y, ...shape })
  const sprout = (y: number, flip: boolean, rest?: Omit<Sprout, 'flip'>) => sprouts.push({ y, flip, ...rest })

  /** Wind around a card's edge, from the last crest (outside it) to `bottom`: one sway in and out per pass. */
  const wind = (outside: number, inside: number, bottom: number, passes: ('over' | 'under')[], pale = false) => {
    const top = crests[crests.length - 1].y
    const sway = (bottom - top) / passes.length
    const flip = outside > inside
    passes.forEach((pass, i) => {
      const from = top + sway * i
      add(inside, from + sway / 2)
      add(outside, from + sway)
      if (pass === 'under') return
      front.push([from, from + sway])
      sprout(from + sway * 0.24, !flip, { size: 0.5, pale: false })
      sprout(from + sway * 0.5, flip, { size: i % 2 ? 0.66 : 0.78, tendril: i % 4 === 2, pale })
      sprout(from + sway * 0.8, flip, { size: 0.54, pale })
    })
  }

  // One wide bend from the first light to the page's edge, then around the calendar.
  add(left, calendar.top - 28, { pull: 0.62 })
  wind(left, calendar.left + 11, calendar.bottom + 14, ['over', 'under'])

  // Sway past the heading, then come inward to pass through each chapter's leaf bud.
  const vine = split ? (story.left + story.right) / 2 - 2 : (chapters[0]?.left ?? story.left + 72) - 33
  const firstBud = (chapters[0]?.top ?? story.bottom) + 8
  const storyDrop = firstBud - calendar.bottom - 14
  add(left + 13, calendar.bottom + 14 + storyDrop * 0.34)
  // (On a wide window it stays at the edge until it is past the heading, then sweeps in below it.)
  add(left, split ? firstBud - 96 : calendar.bottom + 14 + storyDrop * 0.68, split ? { push: 0.95 } : undefined)
  sprout(calendar.bottom + 14 + storyDrop * 0.2, false, { size: 0.57 })
  sprout(calendar.bottom + 14 + storyDrop * 0.5, true, { size: 0.5 })
  chapters.forEach((chapter, i) => {
    const flip = i % 2 > 0
    const y = chapter.top + 8
    add(vine + 5, y, split && i === 0 ? { pull: 0.3 } : undefined)
    sprout(y, flip, { bud: true })
    const next = chapters[i + 1]
    if (!next) return
    const drop = next.top + 8 - y
    add(vine - 9, y + drop / 2)
    sprout(y + drop * 0.36, flip, { size: 0.56 })
    sprout(y + drop * 0.7, !flip, { size: 0.66 })
  })

  // Out to the edge, then a bend that brushes the lights before winding around the word card.
  const wordHeight = words.bottom - words.top
  const lastBud = crests[crests.length - 1].y
  add(left + 2, lastBud + (wordsTie.y - lastBud) * 0.56)
  sprout(lastBud + (wordsTie.y - lastBud) * 0.3, true, { size: 0.62 })
  sprout(lastBud + (wordsTie.y - lastBud) * 0.64, false, { size: 0.58 })
  add(wordsTie.x, wordsTie.y)
  const wordsFold = wordsTie.y + wordHeight * 0.12
  add(left - 2, wordsFold)
  sprout(wordsTie.y + wordHeight * 0.05, true, { size: 0.51 })
  front.push([words.top - 8, wordsFold])
  wind(left - 2, words.left + 10, words.bottom - 24, ['under', 'over', 'under', 'over'])

  // A long S carries the vine onto the other side as the word cloud gives way to photos. Its long
  // handles keep both bends wide.
  const gap = (photos ?? dress).top - words.bottom
  const across = words.bottom - 24
  const landed = words.bottom + gap * 1.6
  front.push([across, words.bottom + 34])
  crests[crests.length - 1].push = SWEEP
  add(right, landed, { pull: SWEEP })
  sprout((across + landed) / 2, false, { size: 0.55 })
  if (photos) wind(right, words.right - 11, (photos.bottom + dress.top) / 2, ['under', 'under', 'over'])
  wind(right, dress.right - 13, dress.bottom + 12, ['over', 'under', 'over'], true)

  // Past the heading, a bend that brushes the arch's lights and comes back out to its edge.
  const toArch = arch.top - 34
  wind(right, right - 14, toArch, ['over'])
  add(archTie.x, archTie.y)
  const archFold = archTie.y + (arch.bottom - archTie.y) * 0.32
  add(right, archFold)
  front.push([toArch, archFold])
  wind(right, arch.right - 10, arch.bottom + 20, ['under', 'over'], true)

  // One last sway beside the schedule, then in to the closing lights.
  wind(right, right - 14, arch.bottom + 20 + (closing.top - arch.bottom - 20) * 0.62, ['over'])
  add(end.x, end.y, { lean: -48, pull: 0.4 })
  front.push([closing.top - 16, height])

  const ink: Stop[] = [
    [start.y, 'gold', 0.89],
    [calendar.top - 26, 'french', 0.53],
    [calendar.bottom, 'sage', 0.68],
    [story.top + 64, 'olive', 0.62],
    [story.bottom, 'olive', 0.85],
    [wordsTie.y, 'olive', 0.94],
    [words.top + wordHeight * 0.31, 'olive', 0.71],
    [words.bottom - 42, 'olive', 0.79],
    [words.bottom + gap * 0.57, 'gold', 0.9],
    [dress.top - 10, 'olive', 0.66],
    [dress.top + 38, 'sage', 0.98],
    [dress.bottom - 40, 'french', 0.35],
    [arch.top - 24, 'french', 0.42],
    [archTie.y, 'gold', 1],
    [archTie.y + 65, 'gold', 0.72],
    [arch.bottom - 20, 'french', 0.46],
    [place.bottom + 9, 'sage', 0.55],
    [end.y, 'champagne', 1],
  ]
  const light: Stop[] = [
    [arch.top - 20, 'glow', 0],
    [archTie.y - 16, 'glow', 0.65],
    [archTie.y + 35, 'champagne', 0.47],
    [archTie.y + 106, 'glow', 0],
    [closing.top - 54, 'glow', 0],
    [end.y, 'glow', 0.65],
  ]

  const stem = growStem(crests)
  // Leaves grow from the stem itself, turned to the way it runs at that height.
  const blooms = sprouts.map(({ y, turn = 0, ...rest }): Bloom => {
    const above = stemAt(stem.samples, 'y', y - 3)
    const below = stemAt(stem.samples, 'y', y + 3)
    const run = (Math.atan2(above.x - below.x, below.y - above.y) * 180) / Math.PI
    return { x: stemAt(stem.samples, 'y', y).x, y, turn: turn + Math.max(-50, Math.min(50, run)), ...rest }
  })

  let previous = 0
  const back = front.map(([top, bottom]): Span => {
    const gap: Span = [previous, top]
    previous = bottom
    return gap
  })

  // Keep every SVG slice under MAX_SLICE px so 3x-DPR phones never hit texture height limits.
  const slices: Slice[] = []
  const pushSpan = (rawTop: number, rawBottom: number, foreground: boolean) => {
    const top = Math.max(0, Math.round(rawTop))
    const bottom = Math.min(Math.ceil(height), Math.round(rawBottom))
    for (let y = top; y < bottom; y += MAX_SLICE) {
      slices.push({ top: y, bottom: Math.min(bottom, y + MAX_SLICE), foreground })
    }
  }
  for (const [top, bottom] of back) pushSpan(top, bottom, false)
  for (const [top, bottom] of front) pushSpan(top, bottom, true)
  slices.sort((a, b) => a.top - b.top)

  return { ...stem, width, height, garlands, start, end, blooms, ink, light, front, slices }
}

function VineBloom({ x, y, flip, size = 0.66, turn = 0, bud, tendril, pale }: Bloom) {
  const scale = bud ? 1 : size
  const green = pale ? GREENS_ON_BLUE.deep : 'var(--color-olive)'
  const sage = pale ? GREENS_ON_BLUE.light : 'var(--color-sage)'
  return (
    <g data-journey-bloom={y} transform={`translate(${x} ${y}) rotate(${turn})`}>
      <g transform={`scale(${flip ? -scale : scale} ${scale})`} stroke={green} strokeWidth="0.9">
        {tendril ? (
          <>
            <path d="M0 0C9-3 18-10 27-22C32-29 43-33 46-26C48-21 42-18 39-22" pathLength="1" fill="none" strokeLinecap="round" strokeDasharray="1 2" className="journey-tendril" />
            <g transform="translate(14 -9) rotate(5) scale(.87)">
              <path d={LEAF} fill={sage} fillOpacity="0.52" className="journey-tendril-leaf" />
            </g>
            <g transform="translate(25 -20) rotate(-106) scale(.66)">
              <path d={LEAF} fill={sage} fillOpacity="0.62" className="journey-tendril-leaf" />
            </g>
          </>
        ) : (
          <g className="journey-leaf">
            <path d={LEAF} transform="rotate(-36)" fill={sage} fillOpacity="0.52" />
            <path d="M0 0Q9-2 20-2.5" transform="rotate(-36)" fill="none" opacity="0.59" />
            {bud && <path d={LEAF} transform="rotate(-146) scale(.83)" fill={sage} fillOpacity="0.46" />}
            {bud && <circle r="2.7" fill="var(--color-ivory)" />}
          </g>
        )}
      </g>
    </g>
  )
}

type Drawing = ReturnType<typeof drawJourney>

function JourneySlice({ id, drawing, slice, isFirst, isLast }: {
  id: string
  drawing: Drawing
  slice: Slice
  isFirst: boolean
  isLast: boolean
}) {
  const height = slice.bottom - slice.top
  const sliceBlooms = drawing.blooms.filter(({ y }) => y >= slice.top && y < slice.bottom)
  const hasStart = isFirst && drawing.start.y >= slice.top && drawing.start.y < slice.bottom
  const hasEnd = isLast && drawing.end.y >= slice.top && drawing.end.y <= slice.bottom
  return (
    <div
      aria-hidden
      data-glass-skip
      data-journey-slice
      data-slice-top={slice.top}
      data-slice-bottom={slice.bottom}
      className={`journey-slice pointer-events-none absolute inset-x-0 ${slice.foreground ? 'z-1' : '-z-10'}`}
      style={{
        top: slice.top,
        height,
        clipPath: `inset(-${BLOOM_PAD}px 0 ${height + BLOOM_PAD}px 0)`,
      }}
    >
      <svg
        width={drawing.width}
        height={height}
        viewBox={`0 ${slice.top} ${drawing.width} ${height}`}
        focusable="false"
        className="block overflow-visible"
      >
        <defs>
          <path id={`${id}-stem`} d={drawing.path} />
          <clipPath id={`${id}-band`}>
            <rect x="0" y={slice.top} width={drawing.width} height={height} />
          </clipPath>
          {([['ink', drawing.ink], ['light', drawing.light]] as const).map(([name, stops]) => (
            <linearGradient key={name} id={`${id}-${name}`} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={drawing.start.y} y2={drawing.end.y}>
              {stops.map(([y, color, opacity]) => (
                <stop key={y} offset={clamp((y - drawing.start.y) / (drawing.end.y - drawing.start.y))} stopColor={`var(--color-${color})`} stopOpacity={opacity} />
              ))}
            </linearGradient>
          ))}
          {hasEnd && (
            <radialGradient id={`${id}-halo`}>
              <stop stopColor="var(--color-glow)" stopOpacity="0.9" />
              <stop offset="0.42" stopColor="var(--color-champagne)" stopOpacity="0.54" />
              <stop offset="1" stopColor="var(--color-champagne)" stopOpacity="0" />
            </radialGradient>
          )}
        </defs>

        <g clipPath={`url(#${id}-band)`} fill="none" strokeLinecap="round">
          <use href={`#${id}-stem`} stroke={`url(#${id}-light)`} strokeWidth="13" opacity="0.19" />
          <use href={`#${id}-stem`} stroke={`url(#${id}-light)`} strokeWidth="5" opacity="0.46" />
          <use href={`#${id}-stem`} stroke={`url(#${id}-ink)`} strokeWidth="1.55" />
        </g>

        <g>
          {hasStart && <circle data-journey-bloom={drawing.start.y} cx={drawing.start.x} cy={drawing.start.y} r="2" fill="var(--color-gold)" />}
          {sliceBlooms.map((bloom) => (
            <VineBloom key={bloom.y} {...bloom} />
          ))}
          {hasEnd && (
            <g data-journey-bloom={drawing.end.y - 26} transform={`translate(${drawing.end.x} ${drawing.end.y})`}>
              <circle r="17" fill={`url(#${id}-halo)`} />
              <path d={SPARK} transform="scale(.68)" fill="var(--color-champagne)" />
              <circle r="1.45" fill="var(--color-ivory)" />
            </g>
          )}
        </g>
      </svg>
    </div>
  )
}

export function JourneyLine() {
  const id = useId()
  const anchor = useRef<HTMLDivElement>(null)
  const tipRef = useRef<HTMLDivElement>(null)
  // How far down the vine has grown. Kept when the layout changes, so it grows on from there.
  const grownTo = useRef<number | undefined>(undefined)
  const [drawing, setDrawing] = useState<Drawing>()

  useLayoutEffect(() => {
    const sheet = anchor.current?.parentElement
    if (!sheet) return

    const section = (id: string) => sheet.querySelector<HTMLElement>(`section[aria-labelledby="${id}"]`)
    const story = section('our-story')
    const words = section('in-a-word')
    const photos = section('photos')
    const dress = section('dress-code')
    const place = section('the-place')
    const closing = section('closing')
    const calendar = sheet.querySelector<HTMLElement>('[data-journey-calendar]')
    const arch = place?.querySelector('figure')
    const lights = (element: HTMLElement | undefined | null) => element?.querySelector<SVGSVGElement>('[data-journey-garland]')
    const wordsLights = lights(words)
    const archLights = lights(arch)
    const closingLights = lights(closing)
    if (!story || !words || !dress || !place || !closing || !calendar || !arch || !wordsLights || !archLights || !closingLights) return
    const chapters = Array.from(story.querySelectorAll<HTMLElement>('[data-journey-chapter]'))

    const measure = () => {
      const sheetRect = sheet.getBoundingClientRect()
      const box = (element: Element): Box => {
        const rect = element.getBoundingClientRect()
        return {
          top: rect.top - sheetRect.top, bottom: rect.bottom - sheetRect.top,
          left: rect.left - sheetRect.left, right: rect.right - sheetRect.left,
        }
      }
      const tie = (element: SVGSVGElement): Garland => {
        const { left, top, right, bottom } = box(element)
        // The lights supply a join as a fraction of their SVG box so it scales with the card.
        const [x, y] = element.getAttribute('data-journey-garland')!.split(' ').map(Number)
        return { element, x: left + (right - left) * x, y: top + (bottom - top) * y }
      }
      const next = drawJourney({
        width: sheetRect.width, height: sheetRect.height, calendar: box(calendar), story: box(story), chapters: chapters.map(box),
        words: box(words), photos: photos ? box(photos) : undefined, dress: box(dress), place: box(place),
        arch: box(arch), closing: box(closing), garlands: [tie(wordsLights), tie(archLights), tie(closingLights)],
      })
      setDrawing((current) => current?.path === next.path && current.height === next.height ? current : next)
    }

    const resize = new ResizeObserver(measure)
    for (const element of [sheet, calendar, story, words, photos, dress, place, arch, closing, ...chapters]) {
      if (element) resize.observe(element)
    }
    measure()
    return () => resize.disconnect()
  }, [])

  useLayoutEffect(() => {
    const sheet = anchor.current?.parentElement
    const tip = tipRef.current
    if (!drawing || !sheet) return

    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const slices = Array.from(sheet.querySelectorAll<HTMLDivElement>('[data-journey-slice]'), (element) => ({
      element,
      top: Number(element.dataset.sliceTop),
      bottom: Number(element.dataset.sliceBottom),
      clip: '',
    }))
    const blooms = Array.from(sheet.querySelectorAll<SVGElement>('[data-journey-bloom]'), (element) => ({
      element,
      y: Number(element.dataset.journeyBloom),
      grown: element.hasAttribute('data-grown'),
    }))
    const garlands = drawing.garlands.map((garland) => ({
      element: garland.element,
      y: garland.y,
      grown: garland.element.hasAttribute('data-grown'),
    }))

    let sheetTop = 0
    let first = 0
    let finish = 0
    let range = 1
    let frame = 0
    let lastFrame = 0
    let resizing = false
    let scrolled = false
    let maxTrail = 0
    let target = 0
    let length = 0
    let speed = 0
    const { samples } = drawing
    const total = samples[samples.length - 1].length
    let tipVisible = tip?.style.opacity === '1'
    let tipLayer = ''

    const measureMetrics = () => {
      const { scrollY, innerHeight } = window
      sheetTop = sheet.getBoundingClientRect().top + scrollY
      first = innerHeight * 0.78
      maxTrail = Math.min(120, innerHeight * 0.15)
      finish = sheetTop + drawing.end.y + GARLAND_GROWTH
      // Finish while the final light is in view, including on short screens and at large text sizes.
      const maxScroll = document.documentElement.scrollHeight - innerHeight
      range = Math.max(1, Math.min(maxScroll, finish - innerHeight * 0.38))
    }

    const setGrown = (element: Element, grown: boolean) => {
      if (grown) element.setAttribute('data-grown', '')
      else element.removeAttribute('data-grown')
    }

    // Distance along the stem, carried on past its end (and before its start) so the tail still eases.
    const lengthAt = (y: number) => stemAt(samples, 'y', y).length + Math.min(0, y - drawing.start.y) + Math.max(0, y - drawing.end.y)
    const heightAt = (length: number) => stemAt(samples, 'length', length).y + Math.min(0, length) + Math.max(0, length - total)

    const aim = () => {
      target = lengthAt(first + (finish - first) * clamp(window.scrollY / range) - sheetTop)
    }

    const draw = () => {
      const y = heightAt(length)
      grownTo.current = y

      for (const slice of slices) {
        const height = slice.bottom - slice.top
        const bottomInset = y <= slice.top
          ? height + BLOOM_PAD
          : y >= slice.bottom
            ? -BLOOM_PAD
            : Math.round((slice.bottom - y) * 10) / 10
        const nextClip = `inset(-${BLOOM_PAD}px 0 ${bottomInset}px 0)`
        if (nextClip !== slice.clip) {
          slice.clip = nextClip
          slice.element.style.clipPath = nextClip
        }
      }

      if (tip) {
        const tipY = Math.max(drawing.start.y, Math.min(drawing.end.y, y))
        const visible = y > drawing.start.y + 8 && y < drawing.end.y - 12
        if (visible) {
          const { x } = stemAt(samples, 'length', length)
          tip.style.transform = `translate3d(${x.toFixed(2)}px, ${tipY.toFixed(2)}px, 0)`
          const layer = drawing.front.some(([top, bottom]) => tipY >= top && tipY < bottom) ? '1' : '-10'
          if (layer !== tipLayer) {
            tipLayer = layer
            tip.style.zIndex = layer
          }
        }
        if (visible !== tipVisible) {
          tipVisible = visible
          tip.style.opacity = visible ? '1' : '0'
        }
      }

      for (const bloom of blooms) {
        const grown = bloom.grown ? y >= bloom.y - 16 : y >= bloom.y
        if (grown !== bloom.grown) {
          bloom.grown = grown
          setGrown(bloom.element, grown)
        }
      }

      for (const garland of garlands) {
        const grown = garland.grown ? y >= garland.y - 16 : y >= garland.y
        if (grown !== garland.grown) {
          garland.grown = grown
          setGrown(garland.element, grown)
        }
      }
    }

    // A critically damped spring along the stem: it gathers speed, coasts after the scroll stops
    // and settles without bouncing. The exact solution, so any frame rate moves the same way.
    const step = (now: number) => {
      // Coalesce scroll and browser bar resize events. Read before drawing, and
      // leave layout alone while the spring coasts to its last target.
      if (resizing) measureMetrics()
      if (scrolled || resizing) aim()
      resizing = scrolled = false
      const dt = lastFrame ? Math.min(0.1, (now - lastFrame) / 1000) : 1 / 60
      lastFrame = now
      const offset = Math.max(-maxTrail, Math.min(maxTrail, length - target))
      const drive = speed + CHASE * offset
      const decay = Math.exp(-CHASE * dt)
      length = target + (offset + drive * dt) * decay
      speed = (speed - CHASE * drive * dt) * decay
      const settled = (length <= 0 && target <= 0) || (Math.abs(length - target) < 0.2 && Math.abs(speed) < 2)
      if (settled) {
        length = target
        speed = 0
      }
      draw()
      frame = settled ? 0 : requestAnimationFrame(step)
    }

    const chase = () => {
      scrolled = true
      if (frame) return
      lastFrame = 0
      frame = requestAnimationFrame(step)
    }

    const onResize = () => {
      resizing = true
      chase()
    }

    const stop = () => {
      window.removeEventListener('scroll', chase)
      window.removeEventListener('resize', onResize)
      cancelAnimationFrame(frame)
      frame = 0
      speed = 0
    }

    const syncMotion = () => {
      stop()
      if (motion.matches) {
        grownTo.current = undefined
        for (const slice of slices) {
          slice.clip = 'none'
          slice.element.style.clipPath = 'none'
        }
        if (tip) {
          tipVisible = false
          tip.style.opacity = '0'
        }
        for (const bloom of blooms) {
          bloom.grown = true
          setGrown(bloom.element, true)
        }
        for (const garland of garlands) {
          garland.grown = true
          setGrown(garland.element, true)
        }
        return
      }
      measureMetrics()
      aim()
      length = grownTo.current === undefined ? target : lengthAt(grownTo.current)
      draw()
      if (length !== target) chase()
      window.addEventListener('scroll', chase, { passive: true })
      window.addEventListener('resize', onResize)
    }

    syncMotion()
    motion.addEventListener('change', syncMotion)
    return () => {
      stop()
      motion.removeEventListener('change', syncMotion)
    }
  }, [drawing])

  return (
    <>
      <div ref={anchor} aria-hidden className="pointer-events-none absolute inset-0 -z-20" />
      {drawing?.slices.map((slice, index) => (
        <JourneySlice
          key={`${slice.foreground ? 'f' : 'b'}-${slice.top}`}
          id={`${id}-s${index}`}
          drawing={drawing}
          slice={slice}
          isFirst={index === 0}
          isLast={index === drawing.slices.length - 1}
        />
      ))}
      {drawing && (
        <div
          ref={tipRef}
          aria-hidden
          data-glass-skip
          data-journey-tip
          className="journey-tip pointer-events-none absolute top-0 left-0 -mt-3 -ml-3 size-6 opacity-0"
        >
          <svg width="24" height="24" viewBox="-12 -12 24 24" focusable="false">
            <defs>
              <radialGradient id={`${id}-tip-halo`}>
                <stop stopColor="var(--color-glow)" stopOpacity="0.9" />
                <stop offset="0.42" stopColor="var(--color-champagne)" stopOpacity="0.54" />
                <stop offset="1" stopColor="var(--color-champagne)" stopOpacity="0" />
              </radialGradient>
            </defs>
            <circle r="9" fill={`url(#${id}-tip-halo)`} />
            <circle r="1.8" fill="var(--color-gold)" />
            <circle r="0.8" fill="var(--color-ivory)" />
          </svg>
        </div>
      )}
    </>
  )
}
