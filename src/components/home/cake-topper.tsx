import { useCallback, useEffect, useId, useRef, useState, type CSSProperties, type PointerEvent } from 'react'

import { Glow } from '@/components/site/glow'
import { Sparks } from '@/components/site/sparks'
import { wedding } from '@/content/wedding'
import { GREENS_ON_BLUE } from '@/lib/palette'

import { REACH, newPair, rest, step } from './topper-physics'

const REDUCED_MOTION = '(prefers-reduced-motion: reduce)'
/** The drawing's box, the line their feet stand on, and where each stands along it. */
const VIEW = { width: 120, height: 120 }
const FEET = 112
const STANDS = { bride: 48, groom: 82 } as const
type Who = keyof typeof STANDS
/** Where their heads meet, as a share of the box: the sparks and the warm light start here. */
const KISS = { left: '54%', top: '24.5%' } satisfies CSSProperties
/** How long a tap keeps them leaning in. */
const KISS_MS = 650
/** Their hair: the ink of the type. Everything else on them is one of the page's own colours. */
const HAIR = 'var(--color-ink)'
const SKIN = 'var(--color-champagne)'
/** The fine line round every ivory or blue shape, as round the garland's petals. */
const LINE = { stroke: 'var(--color-champagne)', strokeWidth: 0.5, strokeLinejoin: 'round', strokeLinecap: 'round' } as const
/** The garland's leaf and the turns of its flower's five petals (as in `fairy-lights.tsx` and `sprig.tsx`). */
const LEAF = 'M0 0 C7 -9 21 -9 28 0 C21 9 7 9 0 0Z'
const PETAL_ANGLES = [0, 72, 144, 216, 288]
type LeafAt = { x: number; y: number; r: number; s: number; light: boolean }
/** Where the leaves sit on the left half of the sprig the pair stand on, measured from the foot line: the right half is its mirror. */
const LEAVES: LeafAt[] = [
  { x: 27.5, y: 1.1, r: 208, s: 0.24, light: true },
  { x: 21.5, y: 1.8, r: 156, s: 0.24, light: false },
  { x: 16, y: 1.3, r: 216, s: 0.25, light: false },
  { x: 11, y: -0.1, r: 170, s: 0.23, light: true },
  { x: 7.4, y: -2.5, r: 230, s: 0.23, light: true },
  { x: 4.3, y: -4.9, r: 240, s: 0.19, light: false },
]
/**
 * The garden arch behind them, in the drawing's own units: the hoop, the leaves up its left half
 * in pairs (the right half is their mirror), its few bulbs (mirrored too), and its blooms, which
 * are not mirrored, so the arch is not quite the same on both sides.
 */
const HOOP = `M14 ${FEET - 2} V52 A46 47 0 0 1 106 52 V${FEET - 2}`
const ARCH_LEAVES: LeafAt[] = [
  { x: 14, y: 102.37, r: -135, s: 0.25, light: true },
  { x: 14, y: 102.37, r: -41, s: 0.21, light: false },
  { x: 14, y: 93.11, r: -131, s: 0.27, light: false },
  { x: 14, y: 93.11, r: -45, s: 0.23, light: false },
  { x: 14, y: 83.85, r: -127, s: 0.29, light: true },
  { x: 14, y: 83.85, r: -49, s: 0.25, light: true },
  { x: 14, y: 74.59, r: -134, s: 0.25, light: true },
  { x: 14, y: 74.59, r: -42, s: 0.21, light: false },
  { x: 14, y: 65.34, r: -130, s: 0.27, light: false },
  { x: 14, y: 65.34, r: -46, s: 0.23, light: false },
  { x: 14, y: 56.08, r: -126, s: 0.29, light: true },
  { x: 14, y: 56.08, r: -50, s: 0.25, light: true },
  { x: 14.29, y: 46.77, r: -127, s: 0.25, light: true },
  { x: 14.29, y: 46.77, r: -37, s: 0.21, light: false },
  { x: 16.2, y: 37.64, r: -112, s: 0.27, light: false },
  { x: 16.2, y: 37.64, r: -30, s: 0.23, light: false },
  { x: 19.85, y: 29.07, r: -96, s: 0.29, light: true },
  { x: 19.85, y: 29.07, r: -22, s: 0.25, light: true },
  { x: 25.08, y: 21.41, r: -92, s: 0.25, light: true },
  { x: 25.08, y: 21.41, r: -4, s: 0.21, light: false },
  { x: 31.69, y: 14.96, r: -77, s: 0.27, light: false },
  { x: 31.69, y: 14.96, r: 3, s: 0.23, light: false },
  { x: 39.42, y: 9.97, r: -72, s: 0.29, light: true },
  { x: 39.42, y: 9.97, r: 22, s: 0.25, light: true },
  { x: 47.96, y: 6.64, r: -56, s: 0.25, light: true },
  { x: 47.96, y: 6.64, r: 30, s: 0.21, light: false },
]
const ARCH_BULBS = [
  { x: 14, y: 69.99 },
  { x: 15.02, y: 42.18 },
  { x: 22.29, y: 25.08 },
  { x: 43.65, y: 8.07 },
]
const ARCH_BLOOMS = [
  { x: 35.93, y: 11.95, size: 0.52, turn: -30 },
  { x: 52.19, y: 6.37, size: 0.36, turn: 12 },
  { x: 20.33, y: 27.35, size: 0.34, turn: 40 },
  { x: 99.17, y: 27.35, size: 0.46, turn: 28 },
  { x: 106, y: 53.22, size: 0.32, turn: -14 },
]

/** One of the garland's leaves, in either of its two greens. */
function Leaf({ x, y, r, s, light }: LeafAt) {
  return <path d={LEAF} fill={light ? GREENS_ON_BLUE.light : GREENS_ON_BLUE.deep} opacity={light ? 0.95 : 0.9} transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`} />
}

/** One of the garland's wildflowers: five ivory petals with a fine champagne line, round a warm centre. */
function Bloom({ x, y, size, turn = 0 }: { x: number; y: number; size: number; turn?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${size})`}>
      <g fill="var(--color-ivory)" stroke="var(--color-champagne)" strokeWidth="0.65">
        {PETAL_ANGLES.map((angle) => (
          <ellipse key={angle} cy="-6" rx="4" ry="6" transform={`rotate(${angle})`} />
        ))}
      </g>
      <circle r="2.65" fill="var(--color-glow)" />
    </g>
  )
}

/**
 * The pair's movement: `svg`, `bride` and `groom` go on the drawing and its two figures, and the
 * handlers on the button around it. Each figure turns about its feet by the `transform` attribute
 * (inside inline SVG, where the glass sees it), on the springs in `topper-physics.ts`. Nothing
 * runs while they stand still, and nothing stirs them but the visitor: a toy that swayed by
 * itself kept a phone redrawing it with nobody touching it. Under reduced motion they never
 * move, and a kiss is only the light.
 */
function useTopper(onKiss: () => void) {
  const svg = useRef<SVGSVGElement>(null)
  const bride = useRef<SVGGElement>(null)
  const groom = useRef<SVGGElement>(null)
  const body = useRef({ pair: newPair(), frame: 0, last: 0 })
  const drag = useRef<{ who: Who; pointer: number; from: number; offset: number; moved: boolean } | null>(null)
  /** When a drag last ended: the click that follows a drag is not a tap. */
  const draggedAt = useRef(-Infinity)
  const kissed = useRef(onKiss)
  useEffect(() => {
    kissed.current = onKiss
  }, [onKiss])

  const draw = useCallback(() => {
    const { pair } = body.current
    bride.current?.setAttribute('transform', `rotate(${pair.bride.angle.toFixed(2)} ${STANDS.bride} ${FEET})`)
    groom.current?.setAttribute('transform', `rotate(${pair.groom.angle.toFixed(2)} ${STANDS.groom} ${FEET})`)
  }, [])

  const tick = useCallback(
    (time: number) => {
      const b = body.current
      // A background tab's long gap would fling them: never integrate more than a thirtieth of a second.
      const dt = b.last ? Math.min((time - b.last) / 1000, 1 / 30) : 1 / 60
      b.last = time
      const { kissed: met, still } = step(b.pair, dt, time)
      if (still) rest(b.pair)
      draw()
      if (met) kissed.current()
      if (still) {
        b.frame = 0
        b.last = 0
        return
      }
      b.frame = requestAnimationFrame(tick)
    },
    [draw],
  )

  const wake = useCallback(() => {
    const b = body.current
    if (b.frame) return
    if (window.matchMedia(REDUCED_MOTION).matches) {
      // Nothing moves, and no push is saved up for later.
      rest(b.pair)
      draw()
      return
    }
    b.frame = requestAnimationFrame(tick)
  }, [draw, tick])

  /** Where the pointer is in the drawing's own units, and the lean that puts a figure's head under it. */
  const pointIn = (e: PointerEvent) => {
    const matrix = svg.current?.getScreenCTM()
    return matrix ? new DOMPoint(e.clientX, e.clientY).matrixTransform(matrix.inverse()) : null
  }
  const leanTo = (who: Who, p: DOMPoint) => (Math.atan2(p.x - STANDS[who], Math.max(10, FEET - p.y)) * 180) / Math.PI

  const grab = (e: PointerEvent<HTMLButtonElement>) => {
    if (drag.current || (e.pointerType === 'mouse' && e.button !== 0) || window.matchMedia(REDUCED_MOTION).matches) return
    const p = pointIn(e)
    if (!p) return
    // Whoever is nearer the finger; they keep their lean under it, so nothing jumps.
    const who: Who = p.x < (STANDS.bride + STANDS.groom) / 2 ? 'bride' : 'groom'
    const f = body.current.pair[who]
    drag.current = { who, pointer: e.pointerId, from: e.clientX, offset: leanTo(who, p) - f.angle, moved: false }
    f.held = true
    f.target = f.angle
    e.currentTarget.setPointerCapture(e.pointerId)
    wake()
  }

  const pull = (e: PointerEvent<HTMLButtonElement>) => {
    const d = drag.current
    const p = d?.pointer === e.pointerId ? pointIn(e) : null
    if (!d || !p) return
    if (Math.abs(e.clientX - d.from) > 4) d.moved = true
    const [low, high] = d.who === 'bride' ? [-REACH.away, REACH.towards] : [-REACH.towards, REACH.away]
    body.current.pair[d.who].target = Math.max(low, Math.min(high, leanTo(d.who, p) - d.offset))
  }

  const release = (e: PointerEvent<HTMLButtonElement>) => {
    const d = drag.current
    if (!d || d.pointer !== e.pointerId) return
    drag.current = null
    if (d.moved) draggedAt.current = performance.now()
    const f = body.current.pair[d.who]
    f.held = false
    f.target = 0
    wake()
  }

  /** A tap, a click, or Enter or Space on the keyboard: they lean in for a kiss. */
  const tap = () => {
    if (performance.now() - draggedAt.current < 400) return
    if (window.matchMedia(REDUCED_MOTION).matches) {
      kissed.current()
      return
    }
    body.current.pair.kissUntil = performance.now() + KISS_MS
    wake()
  }

  useEffect(() => {
    const el = svg.current
    const b = body.current
    if (!el) return
    // They arrive and find their balance: a small sway towards each other, once the entrance has
    // set them down (sooner when Home is opened again). After that only a finger moves them.
    const landing = setTimeout(
      () => {
        b.pair.bride.velocity += 40
        b.pair.groom.velocity -= 34
        wake()
      },
      el.closest('[data-again]') ? 500 : 2300,
    )
    return () => {
      clearTimeout(landing)
      cancelAnimationFrame(b.frame)
      b.frame = 0
      b.last = 0
    }
  }, [wake])

  return { svg, bride, groom, handlers: { onPointerDown: grab, onPointerMove: pull, onPointerUp: release, onPointerCancel: release, onLostPointerCapture: release, onClick: tap } }
}

/**
 * Danica and Miguel as a cake-topper pair, drawn in the hero's own hand: ivory shapes with a fine
 * champagne line, like the garland's flowers. Her gown and veil are ivory, his suit is French Blue
 * (lit, so it stands off the blue behind it), her bouquet, the flower in her hair and the one on
 * his lapel are the garland's wildflower, and they hold hands under a small garden arch wound with
 * its leaves, its blooms and a few warm bulbs. They stand on a sprig of the same greenery.
 * `className` sizes and places them: give it a height, and the width follows. They are a toy:
 * drag either one sideways and it leans (their hands part), let go and it sways back; bring one
 * close and the other leans in; tap them (or press Enter) and they kiss, with a spray of warm
 * sparks and a swell of light. `onKiss` tells the page each time their heads meet.
 *
 * The arch and its bulbs are still: only the two figures ever move, and only under a finger.
 * A finger moving up or down on them still scrolls the page (`touch-pan-y`).
 */
export function CakeTopper({ onKiss, className = '', style }: { onKiss?: () => void; className?: string; style?: CSSProperties }) {
  const { first, second } = wedding.couple
  const [kisses, setKisses] = useState(0)
  const { svg, bride, groom, handlers } = useTopper(() => {
    setKisses((n) => n + 1)
    onKiss?.()
  })
  // The drawing's own shading and floor line, by ids that are this drawing's alone.
  const id = useId()
  const [gown, veil, suit, halo, floor] = ['gown', 'veil', 'suit', 'halo', 'floor'].map((part) => `${id}${part}`)
  const cloth = `url(#${suit})`
  return (
    <button
      type="button"
      aria-label={`${first} and ${second}, as a cake topper under a garden arch. Tap them for a kiss.`}
      className={`relative cursor-grab touch-pan-y rounded-xs select-none [-webkit-touch-callout:none] focus-visible:outline-offset-4 focus-visible:outline-ivory active:cursor-grabbing ${className}`}
      style={{ aspectRatio: `${VIEW.width} / ${VIEW.height}`, ...style }}
      {...handlers}
    >
      {/* A kiss swells a warm light where their heads meet, behind them. */}
      {kisses > 0 && <Glow key={kisses} light="warm" strength={0.5} className="swell size-28 -translate-1/2" style={KISS} />}
      <svg ref={svg} aria-hidden viewBox={`0 0 ${VIEW.width} ${VIEW.height}`} className="pointer-events-none relative block size-full overflow-visible">
        <defs>
          <linearGradient id={gown} x1="1" y1="0" x2="0" y2="0.3">
            <stop offset="0" stopColor="#fffdf8" />
            <stop offset="0.55" stopColor="var(--color-ivory)" />
            <stop offset="1" stopColor="var(--color-mist)" />
          </linearGradient>
          <linearGradient id={veil} gradientUnits="userSpaceOnUse" x1="0" y1="-88" x2="0" y2="0">
            <stop offset="0" stopColor="var(--color-ivory)" stopOpacity="0.7" />
            <stop offset="1" stopColor="var(--color-ivory)" stopOpacity="0.14" />
          </linearGradient>
          {/* French Blue, lit: lighter on her side. */}
          <linearGradient id={suit} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#4aa3e0" />
            <stop offset="0.5" stopColor="var(--color-azure)" />
            <stop offset="1" stopColor="#1c79bd" />
          </linearGradient>
          <radialGradient id={halo}>
            <stop offset="0" stopColor="#fff4d6" stopOpacity="0.95" />
            <stop offset="0.35" stopColor="var(--color-glow)" stopOpacity="0.5" />
            <stop offset="1" stopColor="var(--color-glow)" stopOpacity="0" />
          </radialGradient>
          {/* Nothing of them shows below the sprig: a hem or a heel that tips down as they lean stops at it. */}
          <clipPath id={floor}>
            <rect x={-VIEW.width} y={-VIEW.height} width={VIEW.width * 3} height={VIEW.height + FEET + 0.8} />
          </clipPath>
        </defs>
        {/* The arch, behind them: a thin hoop like the garland's wire, its leaves, bulbs and blooms. Drawn light, never animated. */}
        <path d={HOOP} fill="none" stroke="var(--color-ivory)" strokeOpacity="0.38" strokeWidth="0.6" />
        {[false, true].map((mirrored) => (
          <g key={String(mirrored)} transform={mirrored ? `translate(${VIEW.width} 0) scale(-1 1)` : undefined}>
            {ARCH_LEAVES.map((leaf, i) => (
              <Leaf key={i} {...leaf} />
            ))}
            {ARCH_BULBS.map((bulb) => (
              <g key={bulb.y} transform={`translate(${bulb.x} ${bulb.y})`}>
                <circle r="5.5" fill={`url(#${halo})`} opacity="0.85" />
                <circle r="0.95" fill="#fff6df" />
              </g>
            ))}
          </g>
        ))}
        {ARCH_BLOOMS.map((bloom) => (
          <Bloom key={bloom.x} {...bloom} />
        ))}
        <g clipPath={`url(#${floor})`}>
          <g ref={groom}>
            <g transform={`translate(${STANDS.groom} ${FEET})`}>
              <ellipse cx="-4.5" cy="-1" rx="3.3" ry="1.4" fill={HAIR} />
              <ellipse cx="4.5" cy="-1" rx="3.3" ry="1.4" fill={HAIR} />
              <path d="M-7.4 -45 L-6.8 -1.7 L-2 -1.7 L0 -36 L2 -1.7 L6.8 -1.7 L7.4 -45Z" fill={cloth} {...LINE} strokeWidth="0.45" />
              {/* His far sleeve hangs; his jacket has one seam and two buttons; his near sleeve reaches for her hand. */}
              <path d="M9.2 -75.2 C11.6 -74.6 12.4 -72 12.6 -68 C13.1 -58 13 -50 12.7 -41.4 L9.7 -41.4 C9.9 -50 9.6 -60 8.6 -68 Z" fill={cloth} {...LINE} strokeWidth="0.45" />
              <ellipse cx="11.2" cy="-39.6" rx="1.45" ry="2" fill={SKIN} />
              <path d="M-3.2 -77.2 C-6.6 -76.8 -9.8 -75.8 -10.6 -72.5 L-9.5 -43.4 L9.5 -43.4 L10.6 -72.5 C9.8 -75.8 6.6 -76.8 3.2 -77.2 Z" fill={cloth} {...LINE} strokeWidth="0.45" />
              <path d="M0 -62.3 L0 -43.4" fill="none" stroke="var(--color-ivory)" strokeOpacity="0.55" strokeWidth="0.45" strokeLinecap="round" />
              <ellipse cx="-18.1" cy="-42.3" rx="1.45" ry="2" fill={SKIN} transform="rotate(18 -18.1 -42.3)" />
              <path d="M-9.2 -75.2 C-12 -74.6 -13 -72 -13.6 -68 C-15 -59 -17 -51 -19.1 -44.7 L-16.2 -43.7 C-14 -50 -11.4 -58 -9.6 -66 Z" fill={cloth} {...LINE} strokeWidth="0.45" />
              <path d="M-3 -77.2 L0 -62.8 L3 -77.2 Z" fill="#fffdf8" />
              <path d="M-3.1 -77.3 L-5 -70.5 L-0.1 -62.4 M3.1 -77.3 L5 -70.5 L0.1 -62.4" fill="none" stroke="var(--color-ivory)" strokeOpacity="0.85" strokeWidth="0.5" strokeLinecap="round" strokeLinejoin="round" />
              <circle cy="-56.2" r="0.6" fill="var(--color-champagne)" />
              <circle cy="-50.6" r="0.6" fill="var(--color-champagne)" />
              <path d="M-2 -80.4 L-2.2 -76.4 L2.2 -76.4 L2 -80.4 Z" fill={SKIN} />
              <path d="M-2 -79.4 Q0 -77.8 2 -79.4 L2 -80.4 L-2 -80.4 Z" fill="var(--color-gold)" opacity="0.35" />
              <path d="M-3.4 -78.2 L0 -76.5 L-3.4 -74.8 Z M3.4 -78.2 L0 -76.5 L3.4 -74.8 Z" fill="var(--color-glow)" />
              <Leaf x={-6.6} y={-67.6} r={-215} s={0.14} light />
              <Bloom x={-6.4} y={-68.6} size={0.2} turn={14} />
              <ellipse cy="-85.6" rx="5.1" ry="6" fill={SKIN} />
              <path d="M-5.2 -86.4 C-6 -93.8 6 -94.6 5.6 -86 C5.5 -84.6 5.2 -83.4 4.8 -82.6 C4.9 -85.6 3.6 -88.6 0.6 -89.4 C-2 -90.1 -4.4 -88.8 -5.2 -86.4Z" fill={HAIR} />
            </g>
          </g>
          <g ref={bride}>
            <g transform={`translate(${STANDS.bride} ${FEET})`}>
              {/* Her veil falls behind her and thins towards the floor; her gown has a small train and three fine folds. */}
              <path d="M-1.2 -86.4 C-9.5 -80 -14.6 -60 -17 -38 C-18.8 -22 -22.5 -8.5 -29.5 -0.6 C-23 -1.5 -16 -3.4 -12 -8 C-10 -27 -8 -56 -4.4 -77 Z" fill={`url(#${veil})`} />
              <path d="M-1.2 -86.4 C-9.5 -80 -14.6 -60 -17 -38 C-18.8 -22 -22.5 -8.5 -29.5 -0.6" fill="none" stroke="var(--color-ivory)" strokeOpacity="0.55" strokeWidth="0.4" strokeLinecap="round" />
              <circle cx="-4.9" cy="-80.6" r="2.9" fill={HAIR} />
              <path d="M-4.2 -52 C-6.4 -37 -12.6 -13 -27.6 -1.2 L-27.6 0 L13.4 0 C11 -18 7.2 -38 4.2 -52 Z" fill={`url(#${gown})`} {...LINE} />
              <path d="M-1 -49.5 C-3 -33 -9 -12 -17.4 -1.6 M1.9 -49.5 C2.7 -33 5 -14 7 -1.4 M-2.8 -45 C-6 -30 -12 -14 -22 -3.4" fill="none" stroke="var(--color-champagne)" strokeOpacity="0.9" strokeWidth="0.45" strokeLinecap="round" />
              <path d="M-1.4 -76.4 L-1.7 -70.4 L2.5 -70.4 L2.2 -76.4 Z" fill={SKIN} />
              <path d="M-1.4 -75.2 Q0.6 -73.6 2.2 -75.6 L2.2 -76.4 L-1.4 -76.4 Z" fill="var(--color-gold)" opacity="0.35" />
              <path d="M-6.2 -70.4 Q0.4 -72.6 6.2 -70.4 L5.5 -63.4 L-5.5 -63.4 Z" fill={SKIN} />
              {/* One arm holds her bouquet; the other reaches for his hand. */}
              <path d="M-6.1 -69.4 L-7.2 -58.6 L-0.4 -52.4" fill="none" stroke={SKIN} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M6.1 -69.4 C8.4 -61 12 -51 15.9 -43" fill="none" stroke={SKIN} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M-4.2 -52 C-5.2 -56 -5.9 -60 -5.5 -64.4 Q-2.8 -66.5 0.2 -64.2 Q3 -66.5 5.6 -64.4 C6 -60 5.2 -56 4.2 -52 Z" fill="#fffdf8" {...LINE} />
              <path d="M-4.2 -52 Q0 -50.6 4.2 -52" fill="none" stroke="var(--color-glow)" strokeWidth="0.9" strokeLinecap="round" />
              <ellipse cx="0.7" cy="-80.9" rx="4.9" ry="5.8" fill={SKIN} />
              <path d="M5.5 -82.6 C5.9 -88.8 -5.4 -89.6 -4.7 -80.8 C-4.6 -78.6 -3.9 -76.9 -2.9 -76.1 C-3.3 -79.2 -2.2 -82.8 0.9 -84.5 C2.8 -85.5 4.7 -84.7 5.5 -82.6 Z" fill={HAIR} />
              <Bloom x={-5.6} y={-83.4} size={0.2} turn={20} />
              {/* Her bouquet: four leaves and three of the garland's flowers. */}
              <Leaf x={-1.6} y={-49.6} r={150} s={0.2} light={false} />
              <Leaf x={3.8} y={-49.4} r={30} s={0.2} light />
              <Leaf x={1} y={-48.2} r={82} s={0.19} light={false} />
              <Leaf x={-0.6} y={-48.8} r={118} s={0.16} light />
              <Bloom x={-1} y={-52.2} size={0.3} turn={-12} />
              <Bloom x={3.2} y={-52.4} size={0.26} turn={30} />
              <Bloom x={1.2} y={-49.8} size={0.24} turn={8} />
            </g>
          </g>
        </g>
        {/* The sprig they stand on, in front of their feet: half a stem with the garland's leaves and two of its flowers, and its mirror. */}
        {[false, true].map((mirrored) => (
          <g key={String(mirrored)} transform={mirrored ? `translate(${VIEW.width} ${FEET}) scale(-1 1)` : `translate(0 ${FEET})`}>
            <path d="M4 -5 C11 1 20 2.2 30 0.8 L60.5 0.8" fill="none" stroke={GREENS_ON_BLUE.deep} strokeWidth="0.85" strokeLinecap="round" />
            {LEAVES.map((leaf, i) => (
              <Leaf key={i} {...leaf} />
            ))}
            <Bloom x={13.2} y={-2.6} size={0.42} turn={-18} />
            <Bloom x={6.2} y={-6.6} size={0.28} turn={24} />
          </g>
        ))}
      </svg>
      <span aria-hidden className="pointer-events-none absolute" style={KISS}>
        {kisses > 0 && <Sparks key={kisses} count={11} reach={52} />}
      </span>
    </button>
  )
}
