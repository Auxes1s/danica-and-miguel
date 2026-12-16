import { useCallback, useEffect, useId, useRef, useState, type CSSProperties, type PointerEvent } from 'react'

import { Glow } from '@/components/site/glow'
import { Sparks } from '@/components/site/sparks'
import { wedding } from '@/content/wedding'
import { GREENS_ON_BLUE } from '@/lib/palette'

import { REACH, newPair, rest, step } from './topper-physics'

const REDUCED_MOTION = '(prefers-reduced-motion: reduce)'
/** The drawing's box, the line their feet stand on, and where each stands along it. */
const VIEW = { width: 112, height: 102 }
const FEET = 98
const STANDS = { bride: 34, groom: 78 } as const
type Who = keyof typeof STANDS
/** Where their heads meet, as a share of the box: the sparks and the warm light start here. */
const KISS = { left: '50%', top: '21%' } satisfies CSSProperties
/** How long a tap keeps them leaning in. */
const KISS_MS = 650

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
    // They arrive with the RSVP button under them, and find their balance: a small sway towards
    // each other, once the entrance has set them down (sooner when Home is opened again).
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
 * Danica and Miguel as a cake-topper pair: two small paper-cut figures, in the site's own colours,
 * standing where `className` puts them (on the home hero, on top of the RSVP button). They are a
 * toy: drag either one sideways and it leans, let go and it sways back; bring one close and the
 * other leans in; tap them (or press Enter) and they kiss, with a spray of warm sparks and a
 * swell of light. `onKiss` tells the page each time their heads meet.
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
  const paper = { stroke: 'var(--color-ivory)', strokeOpacity: 0.45, strokeWidth: 0.8 }
  const floor = useId()
  return (
    <button
      type="button"
      aria-label={`${first} and ${second}, as a cake topper. Tap them for a kiss.`}
      className={`relative cursor-grab touch-pan-y rounded-xs select-none [-webkit-touch-callout:none] focus-visible:outline-offset-4 focus-visible:outline-ivory active:cursor-grabbing ${className}`}
      style={{ aspectRatio: `${VIEW.width} / ${VIEW.height}`, ...style }}
      {...handlers}
    >
      {kisses > 0 && <Glow key={kisses} light="warm" strength={0.5} className="swell size-28 -translate-1/2" style={KISS} />}
      <svg ref={svg} aria-hidden viewBox={`0 0 ${VIEW.width} ${VIEW.height}`} className="pointer-events-none block size-full overflow-visible">
        {/* The stand they share: it rests on whatever is under them. */}
        <ellipse cx={VIEW.width / 2} cy={FEET + 1} rx="50" ry="3" fill="var(--color-champagne)" />
        {/* Nothing of them shows below the stand: a hem or a heel that tips down as they lean stops at it. */}
        <clipPath id={floor}>
          <rect x={-VIEW.width} y={-VIEW.height} width={VIEW.width * 3} height={VIEW.height + FEET + 1} />
        </clipPath>
        <g clipPath={`url(#${floor})`}>
          <g ref={bride}>
            <g transform={`translate(${STANDS.bride} ${FEET})`}>
              <path d="M-4 -85Q-25 -68 -28 -12Q-17 -30 -9 -56Z" fill="var(--color-ivory)" fillOpacity="0.5" />
              <path d="M-23 0Q-21 -30 -7 -53L7 -53Q21 -30 23 0Z" fill="var(--color-ivory)" />
              <path d="M-7 -52L-6 -66Q0 -70 6 -66L7 -52Z" fill="var(--color-ivory)" />
              <circle cy="-77" r="8.5" fill="var(--color-champagne)" />
              <path d="M-8.5 -77a8.5 8.5 0 0 1 17 0q-8 -6 -17 0z" fill="var(--color-ink)" />
              <circle cx="-6" cy="-85" r="4.6" fill="var(--color-ink)" />
              {/* Her bouquet: two leaves and three small blooms. */}
              <ellipse cx="13" cy="-42" rx="5" ry="2.2" fill={GREENS_ON_BLUE.deep} transform="rotate(35 13 -42)" />
              <ellipse cx="6" cy="-42" rx="5" ry="2.2" fill="var(--color-sage)" transform="rotate(-40 6 -42)" />
              <circle cx="7" cy="-48" r="3.3" fill="var(--color-glow)" />
              <circle cx="12.5" cy="-49" r="3" fill="var(--color-sky)" />
              <circle cx="10" cy="-44.5" r="2.8" fill="#fff4d6" />
            </g>
          </g>
          <g ref={groom}>
            <g transform={`translate(${STANDS.groom} ${FEET})`}>
              {/* His suit is the site's ink, with a hairline of ivory so it reads on the blue. */}
              <path d="M-9 -44L-8 0L-1 0L0 -30L1 0L8 0L9 -44Z" fill="var(--color-ink)" {...paper} />
              <path d="M-11 -43Q-12.5 -62 -8 -70L8 -70Q12.5 -62 11 -43Z" fill="var(--color-ink)" {...paper} />
              <path d="M-3.4 -70L0 -57L3.4 -70Z" fill="var(--color-ivory)" />
              <path d="M-4 -70.6L0 -68.6L-4 -66.6ZM4 -70.6L0 -68.6L4 -66.6Z" fill="var(--color-glow)" />
              <ellipse cx="-7" cy="-59" rx="3" ry="1.4" fill="var(--color-sage)" transform="rotate(-40 -7 -59)" />
              <circle cx="-6" cy="-61.5" r="1.8" fill="#fff4d6" />
              <circle cy="-80" r="8.5" fill="var(--color-champagne)" />
              <path d="M-8.5 -80a8.5 8.5 0 0 1 17 0q-8 -6 -17 0z" fill="var(--color-ink)" />
            </g>
          </g>
        </g>
      </svg>
      <span aria-hidden className="pointer-events-none absolute" style={KISS}>
        {kisses > 0 && <Sparks key={kisses} count={11} reach={52} />}
      </span>
    </button>
  )
}
