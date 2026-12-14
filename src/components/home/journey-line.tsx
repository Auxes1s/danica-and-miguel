import { useId, useLayoutEffect, useRef, useState } from 'react'

import { GREENS_ON_BLUE } from '@/lib/palette'

type Point = { x: number; y: number }
type Box = { top: number; bottom: number; left: number; right: number }
type Garland = Point & { element: SVGSVGElement }
type Bloom = Point & { flip: boolean; size?: number; turn?: number; bud?: boolean; tendril?: boolean; pale?: boolean }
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
const SCROLL_DELAY = 120
const MAX_SLICE = 700
const BLOOM_PAD = 44
const clamp = (value: number) => Math.max(0, Math.min(1, value))

function unit(from: Point, to: Point) {
  const length = Math.hypot(to.x - from.x, to.y - from.y) || 1
  return { x: (to.x - from.x) / length, y: (to.y - from.y) / length }
}

/** Share a tangent at each join, and keep the handles inside the page and moving downhill. */
function smoothPath(points: Point[], width: number) {
  const tangents = points.map((point, i) => {
    const incoming = unit(points[i - 1] ?? point, point)
    const outgoing = unit(point, points[i + 1] ?? point)
    return unit({ x: 0, y: 0 }, { x: incoming.x + outgoing.x, y: incoming.y + outgoing.y })
  })
  const rail = (point: Point, dx: number) => {
    if (dx === 0) return Infinity
    return (dx > 0 ? width - 9 - point.x : point.x - 9) / Math.abs(dx)
  }
  const commands = [`M ${points[0].x} ${points[0].y}`]
  const samples = [points[0]]
  for (let i = 1; i < points.length; i++) {
    const from = points[i - 1]
    const to = points[i]
    const a = tangents[i - 1]
    const b = tangents[i]
    const rise = (to.y - from.y) * 0.49
    const reach = Math.hypot(to.x - from.x, to.y - from.y) * 0.43
    const first = Math.min(reach, rise / a.y, rail(from, a.x))
    const last = Math.min(reach, rise / b.y, rail(to, -b.x))
    const c1 = { x: from.x + a.x * first, y: from.y + a.y * first }
    const c2 = { x: to.x - b.x * last, y: to.y - b.y * last }
    commands.push(`C ${c1.x} ${c1.y} ${c2.x} ${c2.y} ${to.x} ${to.y}`)

    // The light at the tip uses these coordinates directly, without querying SVG geometry on scroll.
    for (let j = 1; j <= 16; j++) {
      const t = j / 16
      const u = 1 - t
      const a = u * u * u
      const b = 3 * u * u * t
      const c = 3 * u * t * t
      const d = t * t * t
      samples.push({ x: a * from.x + b * c1.x + c * c2.x + d * to.x, y: a * from.y + b * c1.y + c * c2.y + d * to.y })
    }
  }
  return { path: commands.join(' '), samples }
}

/** Each foreground pass starts and ends near the edge where the stem changes depth. */
function drawJourney({ width, height, calendar, story, chapters, words, photos, dress, place, arch, closing, garlands }: Layout) {
  const left = 12
  const right = width - left
  const [wordsTie, archTie, end] = garlands
  const start = { x: width * 0.55, y: 22 }
  const points: Point[] = [start]
  const blooms: Bloom[] = []
  const front: Span[] = []
  const add = (x: number, y: number, bloom?: Omit<Bloom, 'x' | 'y'>) => {
    points.push({ x, y })
    if (bloom) blooms.push({ x, y, ...bloom })
  }

  add(width * 0.22, start.y + (calendar.top - start.y) * 0.11)
  add(left + 5, start.y + (calendar.top - start.y) * 0.39)
  add(left, calendar.top - 13)
  add(calendar.left - 6, calendar.top + 25, { flip: false, turn: -24 })
  add(calendar.left + 3, calendar.top + 77, { flip: false, size: 0.72, turn: -13 })
  add(calendar.left, calendar.top + 125)
  add(calendar.left + 11, calendar.top + 190)
  add(calendar.left - 8, calendar.bottom - 48, { flip: false, turn: 22 })
  add(left + 3, calendar.bottom + 35, { flip: false, size: 0.57 })
  front.push([calendar.top + 24, calendar.top + 125])

  add(left, story.top + 63)
  add(left + 2, (chapters[0]?.top ?? story.bottom) - 43)

  // Come inward after the heading to pass through each chapter's leaf bud.
  const vine = (chapters[0]?.left ?? story.left + 72) - 33
  chapters.forEach((chapter, i) => {
    const flip = i % 2 > 0
    add(vine + (flip ? -4 : 3), chapter.top + 8, { flip, bud: true })
    const next = chapters[i + 1]
    if (next) add(vine + (flip ? 5 : -5), chapter.bottom + (next.top - chapter.bottom) * 0.34, { flip: !flip })
  })

  add(vine - 4, story.bottom + 7)
  add(left + 5, words.top - 35, { flip: false, size: 0.58, turn: -12 })

  // Follow the card's shoulder into the lights, then dip under the paper and emerge twice.
  const wordHeight = words.bottom - words.top
  const wordTopFold = words.top + wordHeight * 0.15
  const wordMiddleOut = words.top + wordHeight * 0.31
  const wordMiddleFold = words.top + wordHeight * 0.57
  const wordBottomOut = words.bottom - wordHeight * 0.17
  add(wordsTie.x, wordsTie.y)
  add(words.left + 22, words.top + wordHeight * 0.078, { flip: true, size: 0.51, turn: 10 })
  add(words.left, wordTopFold)
  add(words.left + 13, words.top + wordHeight * 0.23)
  add(words.left - 6, wordMiddleOut, { flip: false, size: 0.51 })
  add(words.left + 6, words.top + wordHeight * 0.4, { flip: false, tendril: true, size: 0.75, turn: -22 })
  add(words.left + 4, words.top + wordHeight * 0.49, { flip: false, size: 0.68, turn: 13 })
  add(words.left, wordMiddleFold)
  add(words.left + 15, words.top + wordHeight * 0.68)
  add(words.left - 6, wordBottomOut, { flip: false, size: 0.56, turn: -9 })
  add(words.left + 3, words.bottom - 64, { flip: false, tendril: true, size: 0.85, turn: -27 })
  add(words.left - 3, words.bottom - 22, { flip: false, size: 0.66, turn: 24 })
  front.push([words.top - 8, wordTopFold], [wordMiddleOut - 5, wordMiddleFold], [wordBottomOut - 5, words.bottom + 34])

  // A long diagonal carries the vine onto the other side as the word cloud gives way to photos.
  const gap = (photos ?? dress).top - words.bottom
  add(left + 24, words.bottom + gap * 0.21)
  add(width * 0.49, words.bottom + gap * 0.48, { flip: false, size: 0.55, turn: -13 })
  add(right - 26, words.bottom + gap * 0.77)
  add(right, words.bottom + gap * 1.09)
  if (photos) {
    const photoOut = photos.top + (photos.bottom - photos.top) * 0.7
    add(right + 1, photos.top + (photoOut - photos.top) * 0.36, { flip: true, size: 0.61, turn: 14 })
    add(words.right - 9, (photos.top + photoOut) / 2)
    add(words.right + 5, photoOut, { flip: true, turn: -16 })
    add(words.right - 4, photos.bottom - (photos.bottom - photoOut) * 0.56, { flip: true, tendril: true, size: 1.07 })
    add(words.right + 4, photos.bottom - 26, { flip: true, size: 0.72, turn: 17 })
    add(right + 1, photos.bottom + 7)
    front.push([photoOut - 3, photos.bottom - 16])
  }

  add(dress.right - 9, dress.top + 38, { flip: true, tendril: true, pale: true })
  const dressFold = dress.top + (dress.bottom - dress.top) * 0.29
  add(dress.right, dressFold)
  add(dress.right - 9, (dress.top + dress.bottom) / 2)
  add(dress.right + 5, dress.bottom - 81)
  add(dress.right - 1, dress.bottom - 37, { flip: true, size: 0.84, turn: -7, pale: true })
  add(right, place.top + 39, { flip: true, size: 0.59, turn: 21 })
  front.push([dress.top - 8, dressFold], [dress.bottom - 81, dress.bottom + 9])

  // A ray bends in at the arch's shoulder, touches the garland and follows the outside edge down.
  const archFold = archTie.y + (arch.bottom - archTie.y) * 0.32
  add(right - 3, arch.top - 16)
  add(archTie.x, archTie.y)
  add(arch.right, archFold)
  add(arch.right - 12, (archFold + arch.bottom - 81) / 2)
  add(arch.right + 5, arch.bottom - 73, { flip: true, size: 0.68 })
  add(arch.right + 1, arch.bottom - 31, { flip: true, tendril: true, size: 0.78, turn: 2, pale: true })
  add(right + 1, arch.bottom + 28, { flip: true, size: 0.57, turn: 16 })
  add(right - 5, place.bottom + 13, { flip: true, size: 0.62, turn: -13 })
  add(right - 19, closing.top - 28, { flip: true, size: 0.59, turn: 9 })
  add(end.x, end.y)
  front.push([arch.top - 16, archFold], [arch.bottom - 77, arch.bottom + 16], [closing.top - 16, height])

  const ink: Stop[] = [
    [start.y, 'gold', 0.89],
    [calendar.top - 26, 'french', 0.53],
    [calendar.bottom, 'sage', 0.68],
    [story.top + 64, 'olive', 0.62],
    [story.bottom, 'olive', 0.85],
    [wordsTie.y, 'olive', 0.94],
    [wordMiddleOut, 'olive', 0.71],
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

  return { ...smoothPath(points, width), width, height, garlands, start, end, blooms, ink, light, front, slices }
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

/** The stroke runs downhill, so each height has a single position for the light. */
function stemX(samples: Point[], y: number) {
  if (y <= samples[0].y) return samples[0].x
  let first = 0
  let last = samples.length - 1
  if (y >= samples[last].y) return samples[last].x

  while (last - first > 1) {
    const middle = (first + last) >> 1
    if (samples[middle].y <= y) first = middle
    else last = middle
  }
  const a = samples[first]
  const b = samples[last]
  const dy = b.y - a.y
  return dy > 0 ? a.x + (b.x - a.x) * ((y - a.y) / dy) : a.x
}

export function JourneyLine() {
  const id = useId()
  const anchor = useRef<HTMLDivElement>(null)
  const tipRef = useRef<HTMLDivElement>(null)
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
    const saveTheDate = section('save-the-date')
    const calendar = saveTheDate?.querySelector<HTMLElement>('figure') ?? sheet.querySelector<HTMLElement>('.wedding-calendar')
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
      grown: false,
    }))
    const garlands = drawing.garlands.map((garland) => ({
      element: garland.element,
      y: garland.y,
      grown: false,
    }))

    let sheetTop = 0
    let first = 0
    let finish = 0
    let range = 1
    let lastUpdate = 0
    let timer = 0
    let tipVisible = false
    let tipLayer = ''

    const measureMetrics = () => {
      const { scrollY, innerHeight } = window
      sheetTop = sheet.getBoundingClientRect().top + scrollY
      first = innerHeight * 0.78
      finish = sheetTop + drawing.end.y + GARLAND_GROWTH
      // Finish while the final light is in view, including on short screens and at large text sizes.
      const maxScroll = document.documentElement.scrollHeight - innerHeight
      range = Math.max(1, Math.min(maxScroll, finish - innerHeight * 0.38))
    }

    const setGrown = (element: Element, grown: boolean) => {
      if (grown) element.setAttribute('data-grown', '')
      else element.removeAttribute('data-grown')
    }

    const update = () => {
      timer = 0
      lastUpdate = performance.now()
      const y = first + (finish - first) * clamp(window.scrollY / range) - sheetTop

      for (const slice of slices) {
        const height = slice.bottom - slice.top
        const bottomInset = y <= slice.top
          ? height + BLOOM_PAD
          : y >= slice.bottom
            ? -BLOOM_PAD
            : Math.round(slice.bottom - y)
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
          const x = Math.round(stemX(drawing.samples, tipY) * 10) / 10
          tip.style.transform = `translate3d(${x}px, ${Math.round(tipY * 10) / 10}px, 0)`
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

    const schedule = () => {
      if (timer) return
      const remaining = SCROLL_DELAY - (performance.now() - lastUpdate)
      if (remaining <= 0) {
        update()
      } else {
        timer = window.setTimeout(update, remaining)
      }
    }

    const onResize = () => {
      measureMetrics()
      update()
    }

    const stop = () => {
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', onResize)
      clearTimeout(timer)
      timer = 0
    }

    const syncMotion = () => {
      stop()
      if (motion.matches) {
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
      update()
      window.addEventListener('scroll', schedule, { passive: true })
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
