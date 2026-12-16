import { useCallback, useEffect, useId, useRef, useState, type CSSProperties, type PointerEvent } from 'react'

import { Glow } from '@/components/site/glow'
import { Sparks } from '@/components/site/sparks'
import { wedding } from '@/content/wedding'
import { GREENS_ON_BLUE } from '@/lib/palette'

import { REACH, newPair, rest, step } from './topper-physics'

const REDUCED_MOTION = '(prefers-reduced-motion: reduce)'
/** The drawing's box, the line their feet stand on, and where each stands along it. */
const VIEW = { width: 120, height: 104 }
const FEET = 96
const STANDS = { bride: 48, groom: 82 } as const
type Who = keyof typeof STANDS
/** Where their heads meet, as a share of the box: the sparks and the warm light start here. */
const KISS = { left: '54%', top: '13%' } satisfies CSSProperties
/** How long a tap keeps them leaning in. */
const KISS_MS = 650
/** Their skin, its shade under the chin, and their hair (the ink of the type, a touch deeper). */
const SKIN = '#f2d2aa'
const SHADE = '#e2bd92'
const HAIR = '#12283f'
/** The garland's leaf (as in `fairy-lights.tsx` and `sprig.tsx`), and where the leaves sit on the left half of the sprig the pair stand on, measured from the foot line: the right half is its mirror. */
const LEAF = 'M0 0 C7 -9 21 -9 28 0 C21 9 7 9 0 0Z'
const LEAVES = [
  { x: 27.5, y: 1.1, r: 208, s: 0.24, light: true },
  { x: 21.5, y: 1.8, r: 156, s: 0.24, light: false },
  { x: 16, y: 1.3, r: 216, s: 0.25, light: false },
  { x: 11, y: -0.1, r: 170, s: 0.23, light: true },
  { x: 7.4, y: -2.5, r: 230, s: 0.23, light: true },
  { x: 4.3, y: -4.9, r: 240, s: 0.19, light: false },
]

/**
 * The pair's movement: `svg`, `bride` and `groom` go on the drawing and its two figures, and the
 * handlers on the button around it. Each figure turns about its feet by the `transform` attribute
 * (inside inline SVG, where the glass sees it), on the springs in `topper-physics.ts`. Nothing
 * runs while they stand still; now and then a breath of air stirs them, while they are on screen.
 * Under reduced motion they never move, and a kiss is only the light.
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
    let seen = false
    const visibility = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting
    })
    visibility.observe(el)
    const nudge = (her: number, him: number) => {
      b.pair.bride.velocity += her
      b.pair.groom.velocity += him
      wake()
    }
    // They arrive and find their balance: a small sway towards each other, once the entrance has
    // set them down (sooner when Home is opened again).
    const landing = setTimeout(() => nudge(40, -34), el.closest('[data-again]') ? 500 : 2300)
    // A breath of air: a nudge too small to notice as anything but life, when nothing else moves them.
    let side = 1
    const breeze = setInterval(() => {
      if (!seen || document.hidden || b.frame || drag.current) return
      side = -side
      nudge(side * 7, side * 5)
    }, 5200)
    return () => {
      visibility.disconnect()
      clearTimeout(landing)
      clearInterval(breeze)
      cancelAnimationFrame(b.frame)
      b.frame = 0
      b.last = 0
    }
  }, [wake])

  return { svg, bride, groom, handlers: { onPointerDown: grab, onPointerMove: pull, onPointerUp: release, onPointerCancel: release, onLostPointerCapture: release, onClick: tap } }
}

/**
 * Danica and Miguel as a cake-topper pair: two small figures in the site's own colours (her gown
 * and veil in ivory, his suit in the ink of the type, a little of the fairy lights' gold on each),
 * standing on a sprig of the garland's greenery, with a pool of warm light behind them.
 * `className` sizes and places them: give it a height, and the width follows. They are a toy:
 * drag either one sideways and it leans, let go and it sways back; bring one close and the other
 * leans in; tap them (or press Enter) and they kiss, with a spray of warm sparks and a swell of
 * light. `onKiss` tells the page each time their heads meet.
 *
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
  const [gown, veil, suit, floor] = ['gown', 'veil', 'suit', 'floor'].map((part) => `${id}${part}`)
  return (
    <button
      type="button"
      aria-label={`${first} and ${second}, as a cake topper. Tap them for a kiss.`}
      className={`relative cursor-grab touch-pan-y rounded-xs select-none [-webkit-touch-callout:none] focus-visible:outline-offset-4 focus-visible:outline-ivory active:cursor-grabbing ${className}`}
      style={{ aspectRatio: `${VIEW.width} / ${VIEW.height}`, ...style }}
      {...handlers}
    >
      {/* The light they stand in, a little wider than they are; a kiss swells a brighter one where their heads meet. */}
      <Glow light="warm" strength={0.2} className="top-[48%] left-[52%] h-[112%] w-[104%] -translate-1/2" />
      {kisses > 0 && <Glow key={kisses} light="warm" strength={0.5} className="swell size-28 -translate-1/2" style={KISS} />}
      <svg ref={svg} aria-hidden viewBox={`0 0 ${VIEW.width} ${VIEW.height}`} className="pointer-events-none relative block size-full overflow-visible">
        <defs>
          <linearGradient id={gown} x1="1" y1="0" x2="0" y2="0.25">
            <stop offset="0" stopColor="#fffdf8" />
            <stop offset="0.5" stopColor="#fbf8f1" />
            <stop offset="1" stopColor="#dbe6f1" />
          </linearGradient>
          <linearGradient id={veil} gradientUnits="userSpaceOnUse" x1="0" y1="-88" x2="0" y2="0">
            <stop offset="0" stopColor="#fbf8f1" stopOpacity="0.78" />
            <stop offset="1" stopColor="#fbf8f1" stopOpacity="0.16" />
          </linearGradient>
          <linearGradient id={suit} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#27507c" />
            <stop offset="0.55" stopColor="#19395b" />
            <stop offset="1" stopColor="#132c47" />
          </linearGradient>
          {/* Nothing of them shows below the sprig: a hem or a heel that tips down as they lean stops at it. */}
          <clipPath id={floor}>
            <rect x={-VIEW.width} y={-VIEW.height} width={VIEW.width * 3} height={VIEW.height + FEET + 0.8} />
          </clipPath>
        </defs>
        <g clipPath={`url(#${floor})`}>
          <g ref={groom}>
            <g transform={`translate(${STANDS.groom} ${FEET})`}>
              <ellipse cx="-4.6" cy="-1" rx="3.4" ry="1.5" fill="#0e2236" />
              <ellipse cx="4.6" cy="-1" rx="3.4" ry="1.5" fill="#0e2236" />
              <path d="M-7.6 -45 L-7 -1.6 L-2 -1.6 L0 -36 L2 -1.6 L7 -1.6 L7.6 -45Z" fill={`url(#${suit})`} />
              <ellipse cx="-11.3" cy="-39.8" rx="1.5" ry="2.1" fill={SKIN} />
              <ellipse cx="11.3" cy="-39.8" rx="1.5" ry="2.1" fill={SKIN} />
              {/* His jacket, lit from her side, with its seams and one button. */}
              <path d="M-3.2 -77.4 C-6.6 -77 -10.6 -75.8 -11.9 -72.2 C-13.2 -65 -13.4 -52 -12.9 -41.6 L-9.8 -41.6 L-9.4 -43.6 L9.4 -43.6 L9.8 -41.6 L12.9 -41.6 C13.4 -52 13.2 -65 11.9 -72.2 C10.6 -75.8 6.6 -77 3.2 -77.4 Z" fill={`url(#${suit})`} />
              <path d="M-8.8 -67 C-9.6 -59 -9.8 -50 -9.6 -43.6 M8.8 -67 C9.6 -59 9.8 -50 9.6 -43.6 M0 -62.5 L0 -43.6" fill="none" stroke="#0c1f33" strokeOpacity="0.6" strokeWidth="0.7" strokeLinecap="round" />
              <path d="M-3 -77.4 L0 -63.5 L3 -77.4 Z" fill="var(--color-ivory)" />
              <path d="M-3 -77.4 L-0.2 -62.5 M3 -77.4 L0.2 -62.5" fill="none" stroke="#4a739f" strokeWidth="0.7" strokeLinecap="round" />
              <circle cy="-56" r="0.7" fill="#4a739f" />
              <rect x="-2.1" y="-80.6" width="4.2" height="4" fill={SHADE} />
              <path d="M-3.3 -78.2 L0 -76.6 L-3.3 -75 Z M3.3 -78.2 L0 -76.6 L3.3 -75 Z" fill="var(--color-glow)" />
              <ellipse cx="-7.6" cy="-67.2" rx="2.2" ry="1" fill={GREENS_ON_BLUE.light} transform="rotate(-35 -7.6 -67.2)" />
              <circle cx="-6.2" cy="-68.6" r="1.5" fill="#fffdf8" />
              <circle cx="-6.2" cy="-68.6" r="0.5" fill="var(--color-glow)" />
              <ellipse cy="-85.8" rx="5.6" ry="6.6" fill={SKIN} />
              <path d="M-5.8 -86.2 C-6.6 -94.2 6.2 -95 6 -86.6 C5 -89.8 2 -91.4 -1 -90.6 C-3.4 -90 -5.2 -88.4 -5.8 -86.2Z" fill={HAIR} />
            </g>
          </g>
          <g ref={bride}>
            <g transform={`translate(${STANDS.bride} ${FEET})`}>
              {/* Her veil falls behind her and thins towards the floor; her gown has a small train and two soft folds. */}
              <path d="M-1.6 -87.6 C-9.5 -81 -14.5 -60 -17 -38 C-18.8 -22 -22.5 -8.5 -29.5 -0.8 C-23 -1.6 -16 -3.4 -12 -8 C-10 -27 -8 -56 -4.6 -77 Z" fill={`url(#${veil})`} />
              <path d="M-4.7 -51.5 C-6.8 -37 -13 -13 -28 -1 L-28 0 L13.6 0 C11.2 -18 7.4 -38 4.7 -51.5 Z" fill={`url(#${gown})`} />
              <path d="M-1.2 -49 C-3 -33 -9 -12 -17 -1.5 M1.8 -49 C2.6 -33 5 -14 7 -1.2" fill="none" stroke="#c9c2b2" strokeOpacity="0.75" strokeWidth="0.6" strokeLinecap="round" />
              <rect x="-1.5" y="-76.6" width="3.8" height="5.6" fill={SHADE} />
              <path d="M-6.4 -70.8 Q0 -73 6.4 -70.8 L5.7 -63.5 L-5.7 -63.5 Z" fill={SKIN} />
              <path d="M-4.7 -51.5 C-5.6 -56 -6.2 -60 -5.8 -64.6 Q-3 -66.6 0 -64.4 Q3 -66.6 5.8 -64.6 C6.2 -60 5.6 -56 4.7 -51.5 Z" fill="#fffdf8" />
              <path d="M-6.3 -69.6 L-7.3 -58.4 L-0.6 -51.6 M6.3 -69.6 L7.3 -58.4 L2.6 -51.8" fill="none" stroke={SKIN} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M-4.7 -51.5 Q0 -50 4.7 -51.5" fill="none" stroke="var(--color-champagne)" strokeWidth="1" />
              <ellipse cx="0.5" cy="-80.8" rx="5.3" ry="6.2" fill={SKIN} />
              <path d="M5.7 -82.6 C6 -89.2 -5.8 -89.8 -5.1 -80.6 C-5 -78.4 -4.2 -76.6 -3.2 -75.8 C-3.6 -79 -2.4 -82.8 0.8 -84.6 C2.8 -85.6 4.8 -84.8 5.7 -82.6 Z" fill={HAIR} />
              <circle cx="-5.6" cy="-78.6" r="3" fill={HAIR} />
              {/* Her bouquet: three leaves and three small blooms. */}
              <ellipse cx="-2.6" cy="-49.4" rx="3" ry="1.2" fill={GREENS_ON_BLUE.deep} transform="rotate(150 -2.6 -49.4)" />
              <ellipse cx="4.8" cy="-49.2" rx="3" ry="1.2" fill={GREENS_ON_BLUE.light} transform="rotate(30 4.8 -49.2)" />
              <ellipse cx="1" cy="-46.8" rx="2.6" ry="1.1" fill={GREENS_ON_BLUE.deep} transform="rotate(80 1 -46.8)" />
              <circle cx="-0.4" cy="-52.2" r="2.3" fill="#ffe7bd" />
              <circle cx="3" cy="-52.6" r="2" fill="var(--color-glow)" />
              <circle cx="1.4" cy="-49.8" r="1.9" fill="#fff" />
              <circle cx="1.4" cy="-49.8" r="0.6" fill="var(--color-glow)" />
            </g>
          </g>
        </g>
        {/* The sprig they stand on, in front of their feet: half a stem with the garland's leaves, and its mirror. */}
        {[false, true].map((mirrored) => (
          <g key={String(mirrored)} transform={mirrored ? `translate(${VIEW.width} ${FEET}) scale(-1 1)` : `translate(0 ${FEET})`}>
            <path d="M4 -5 C11 1 20 2.2 30 0.8 L60.5 0.8" fill="none" stroke={GREENS_ON_BLUE.deep} strokeWidth="0.85" strokeLinecap="round" />
            {LEAVES.map((leaf, i) => (
              <path key={i} d={LEAF} fill={leaf.light ? GREENS_ON_BLUE.light : GREENS_ON_BLUE.deep} opacity={leaf.light ? 0.95 : 0.9} transform={`translate(${leaf.x} ${leaf.y}) rotate(${leaf.r}) scale(${leaf.s})`} />
            ))}
          </g>
        ))}
      </svg>
      <span aria-hidden className="pointer-events-none absolute" style={KISS}>
        {kisses > 0 && <Sparks key={kisses} count={11} reach={52} />}
      </span>
    </button>
  )
}
