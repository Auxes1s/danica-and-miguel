import { useId, type ComponentProps, type CSSProperties } from 'react'

const LEAF = 'M0 0 C7 -9 21 -9 28 0 C21 9 7 9 0 0Z'
const LOBES = 6
const FLOWER_ANCHORS = [
  { at: 0.19, scale: 1 },
  { at: 0.83, scale: -0.8 },
]
const PETAL_ANGLES = [0, 72, 144, 216, 288]
/** A light's halo and the bulb at its heart, as radii in the drawing's units (its box is 400 by 100). */
const HALO = 11
const BULB = 1.9
/** A share of the box, short enough to print the same on the server and in the browser. */
const share = (part: number, whole: number) => `${+((part / whole) * 100).toFixed(3)}%`

// Pause a whole string between visits, keeping each bulb's place in its cycle.
export function watchLights(element: HTMLElement | null) {
  if (!element) return
  const visibility = new IntersectionObserver(([entry]) => {
    element.toggleAttribute('data-lights-paused', !entry.isIntersecting)
  })
  visibility.observe(element)
  return () => visibility.disconnect()
}

type Point = { x: number; y: number }

function vineArc(start: Point, end: Point, startSlope: number, endSlope: number, index: number) {
  const above = index % 2 === 0
  const direction = above ? -1 : 1
  const run = (end.x - start.x) / 3
  const a = { x: start.x + run, y: start.y + run * startSlope + direction * (11 - index * 0.8) }
  const b = { x: end.x - run, y: end.y - run * endSlope + direction * (10.2 - index * 0.8) }
  const d = `M ${start.x} ${start.y} C ${a.x} ${a.y} ${b.x} ${b.y} ${end.x} ${end.y}`
  const y = (start.y + 3 * a.y + 3 * b.y + end.y) / 8
  const x = (start.x + end.x) / 2
  return { d, x, y, above, index }
}

/**
 * A string of warm fairy lights, draped across its box like a real one: a thin wire hanging in
 * a curve, small bulbs along it, each in a soft halo that breathes at its own pace. The wire and
 * its greenery are inline SVG and each light is a small box with a gradient, both of which the
 * glass can see: a pane of glass over the string bends the lights.
 *
 * The lights are boxes of their own, over the drawing, because they never stop breathing: a
 * phone fades a box without drawing anything again, but a shape that fades inside an SVG has
 * Safari draw the whole string again on every frame, on every page that hangs one.
 *
 * `sag` is how far the middle hangs below the ends, as a share of the box's height.
 * `on` switches the string on as the page opens: `on` ms in, the bulbs light one after another
 * along the wire, `step` ms apart (opacity only). Left out, the lights are on from the start.
 * `lit` hands the switch to the page instead: that many bulbs are on, counted from the left, and
 * the rest wait dark (the RSVP's photo line lights them as a photo goes up).
 * `leaves` twines greenery along the wire, in two greens: a garland.
 * `vine` lets the homepage journey train a growing vine onto the wire from one side.
 * `hanging` lets some of the bulbs hang on short drops below the wire.
 * `flowers` adds two little bunches of wildflowers to the wire.
 */
export function FairyLights({
  count = 15,
  sag = 0.7,
  wire = 'rgb(22 50 79 / 0.35)',
  on,
  step = 60,
  lit,
  leaves,
  vine,
  hanging = false,
  flowers = false,
  className = '',
}: {
  count?: number
  sag?: number
  wire?: string
  on?: number
  step?: number
  lit?: number
  leaves?: { light: string; deep: string }
  vine?: 'left' | 'right'
  hanging?: boolean
  flowers?: boolean
  className?: string
}) {
  const id = useId().replace(/:/g, '')
  const W = 400
  const H = 100
  const top = 10
  // A quadratic curve from one end to the other; its control point sets the drape.
  const control = { x: W / 2, y: top + sag * (H - top) * 2 }
  const at = (t: number) => ({
    x: (1 - t) * (1 - t) * 0 + 2 * (1 - t) * t * control.x + t * t * W,
    y: (1 - t) * (1 - t) * top + 2 * (1 - t) * t * control.y + t * t * top,
  })
  // The wire's direction at `t`, in degrees: the leaves grow along it.
  const angle = (t: number) => (Math.atan2(2 * (1 - t) * (control.y - top) + 2 * t * (top - control.y), 2 * (1 - t) * control.x + 2 * t * (W - control.x)) * 180) / Math.PI
  const bulbs = Array.from({ length: count }, (_, i) => at((i + 0.5) / count))
  const drops = hanging ? [0, 4, 0, 11, 0, 7, 3] : [0]
  const vineAt = (i: number) => vine === 'right' ? 0.84 - (0.38 * i / LOBES) : 0.12 + (0.44 * i / LOBES)
  const vineStart = at(vineAt(0))
  const arcs = vine ? Array.from({ length: LOBES }, (_, i) => {
    const t0 = vineAt(i)
    const t1 = vineAt(i + 1)
    const slope = (t: number) => 2 * (control.y - top) * (1 - 2 * t) / W
    return vineArc(at(t0), at(t1), slope(t0), slope(t1), i)
  }) : []
  const greens = leaves ?? { light: 'var(--color-sage)', deep: 'var(--color-olive)' }
  const leafAngle = (above: boolean) => {
    const turn = above ? -42 : 35
    return vine === 'right' ? 180 - turn : turn
  }

  // Alternate in front of and behind the wire. The bulbs sit above both sets of leaves.
  const drawVine = (above: boolean) => arcs.filter((arc) => arc.above === above).map((arc) => (
    <g key={arc.x}>
      <path
        d={arc.d}
        pathLength="1"
        fill="none"
        stroke={above ? greens.deep : greens.light}
        strokeWidth="1.45"
        strokeLinecap="round"
        strokeDasharray="1 2"
        className="fairy-vine-arc"
        style={{ transitionDelay: `${arc.index * 55}ms` }}
      />
      <g transform={`translate(${arc.x} ${arc.y}) rotate(${leafAngle(above)})`}>
        <path
          d={LEAF}
          fill={above ? greens.deep : greens.light}
          className="fairy-vine-leaf"
          style={{
            '--leaf-scale': above ? 0.55 : 0.46,
            transitionDelay: `${arc.index * 55 + 110}ms`,
          } as CSSProperties}
        />
      </g>
    </g>
  ))

  // Each bulb hangs `drop` below the wire, a little under where the wire passes.
  const hung = bulbs.map((b, i) => ({ ...b, hangs: b.y + 3 + drops[i % drops.length] }))
  const switched = lit !== undefined || on !== undefined

  return (
    <div ref={watchLights} aria-hidden className={`pointer-events-none absolute ${className}`}>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" data-journey-garland={vine ? `${vineStart.x / W} ${vineStart.y / H}` : undefined} className="absolute inset-0 size-full overflow-visible">
        {flowers && (
          <defs>
            <g id={`wildflower-${id}`}>
              <g fill="var(--color-ivory)" stroke="var(--color-champagne)" strokeWidth="0.65">
                {PETAL_ANGLES.map((turn) => <ellipse key={turn} cy="-6" rx="4" ry="6" transform={`rotate(${turn})`} />)}
              </g>
              <circle r="2.65" fill="var(--color-glow)" />
            </g>
          </defs>
        )}
        {drawVine(false)}
        <path d={`M0 ${top} Q${control.x} ${control.y} ${W} ${top}`} fill="none" stroke={wire} strokeWidth="0.8" vectorEffect="non-scaling-stroke" />
        {drawVine(true)}
        {/* Between every two bulbs a pair of leaves, one either side, growing along the wire like a vine. */}
        {leaves && !vine &&
          Array.from({ length: (count - 1) * 2 }, (_, k) => {
            const i = k >> 1
            const above = k % 2 === 0
            const t = (i + 1) / count + (above ? -0.012 : 0.012)
            const p = at(t)
            return (
              <path
                key={`leaf-${k}`}
                d={LEAF}
                fill={(i + k) % 3 ? leaves.light : leaves.deep}
                opacity="0.92"
                transform={`translate(${p.x} ${p.y}) rotate(${angle(t) + (above ? -38 : 34)}) scale(${above ? 0.5 : 0.42})`}
              />
            )
          })}
        {flowers && FLOWER_ANCHORS.map(({ at: t, scale }) => {
          const p = at(t)
          return (
            <g key={t} transform={`translate(${p.x} ${p.y}) rotate(${angle(t)}) scale(${scale} ${Math.abs(scale)})`}>
              <path d="M0 0C-6-5-14-8-17-17M0 0C7-2 13-5 18-13" fill="none" stroke={greens.light} strokeWidth="1.3" strokeLinecap="round" />
              <path d={LEAF} fill={greens.deep} transform="translate(-6 -5) rotate(-142) scale(.46)" />
              <path d={LEAF} fill={greens.light} transform="translate(4 -2) rotate(24) scale(.5)" />
              <use href={`#wildflower-${id}`} transform="translate(-17 -17) rotate(10)" />
              <use href={`#wildflower-${id}`} transform="translate(18 -13) rotate(32) scale(.67)" opacity="0.92" />
            </g>
          )
        })}
        {/* What stays put of each bulb: the drop it hangs on and, on a string that is switched on, its dark glass. */}
        {hung.map((b, i) => (
          <g key={i}>
            {b.hangs > b.y + 3 && <path d={`M ${b.x} ${b.y} V ${b.hangs}`} stroke={wire} strokeWidth="0.75" vectorEffect="non-scaling-stroke" />}
            {switched && <circle cx={b.x} cy={b.hangs} r={BULB} fill={wire} />}
          </g>
        ))}
      </svg>
      {hung.map((b, i) => {
        // Each bulb keeps its own time (fixed per bulb, so the server and the browser agree):
        // 1.6 to 3.4 s a breath, started 0 to 2.8 s in, so the string never pulses as one.
        const pace = { '--t': `${1.6 + ((i * 37) % 19) / 10}s`, '--d': `${((i * 53) % 29) / 10}s` } as CSSProperties
        // The halo's box, stretched with the drawing; the bulb sits at its heart.
        const place = { left: share(b.x - HALO, W), top: share(b.hangs - HALO, H), width: share(HALO * 2, W), height: share(HALO * 2, H) }
        const heart = share(HALO - BULB, HALO * 2)
        return (
          <span
            key={i}
            className={`absolute ${lit !== undefined ? 'bulb' : on !== undefined ? 'ignite' : ''}`}
            data-lit={lit !== undefined && i < lit ? '' : undefined}
            style={on !== undefined && lit === undefined ? ({ ...place, '--on': `${on + i * step}ms` } as CSSProperties) : place}
          >
            <span className="fairy-halo twinkle absolute inset-0" style={pace} />
            <span className="twinkle-core absolute rounded-[50%] bg-[#fff6df]" style={{ ...pace, inset: heart }} />
          </span>
        )
      })}
    </div>
  )
}

/**
 * A string of lights wide enough for any window. One FairyLights is a phone's width of wire,
 * drawn in its box: stretched across a desktop its bulbs and leaves would smear. So a wider box
 * hangs more of them side by side, pinned up where they meet, each about as wide as on a phone.
 *
 * `more` is one entry per extra swag: the classes that bring it in (`hidden md:block`). A swag
 * that isn't shown costs nothing. `className` places the whole string. The journey's vine climbs
 * one swag only: the first (`vine="left"`) or the last (`right`).
 */
export function Garland({ more, className = '', vine, on, ...lights }: { more: string[] } & ComponentProps<typeof FairyLights>) {
  const swag = (key: string, shown: string, index: number, climbs: boolean) => (
    <div key={key} className={`relative h-full min-w-0 flex-1 ${shown}`}>
      <FairyLights {...lights} vine={climbs ? vine : undefined} on={on === undefined ? undefined : on + index * 220} className="inset-0" />
    </div>
  )
  const extras = more.map((shown, i) => swag(shown, shown, vine === 'right' ? i : i + 1, false))
  const own = swag('own', '', vine === 'right' ? more.length : 0, true)
  return (
    <div aria-hidden className={`pointer-events-none absolute flex ${className}`}>
      {vine === 'right' ? [...extras, own] : [own, ...extras]}
    </div>
  )
}
