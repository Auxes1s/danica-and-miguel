import { useId, type CSSProperties } from 'react'

const LEAF = 'M0 0 C7 -9 21 -9 28 0 C21 9 7 9 0 0Z'
const FLOWER_ANCHORS = [
  { at: 0.19, scale: 1 },
  { at: 0.83, scale: -0.8 },
]
const PETAL_ANGLES = [0, 72, 144, 216, 288]

/**
 * A string of warm fairy lights, draped across its box like a real one: a thin wire hanging in
 * a curve, small bulbs along it, each in a soft halo that breathes at its own pace. Inline SVG
 * with gradient fills, which the glass can see: a pane of glass over it bends the lights.
 *
 * `sag` is how far the middle hangs below the ends, as a share of the box's height.
 * `on` switches the string on as the page opens: `on` ms in, the bulbs light one after another
 * along the wire, `step` ms apart (opacity only). Left out, the lights are on from the start.
 * `leaves` twines greenery along the wire, in two greens: a garland.
 * `hanging` lets some of the bulbs hang on short drops below the wire.
 * `flowers` adds two little bunches of wildflowers to the wire.
 */
export function FairyLights({
  count = 15,
  sag = 0.7,
  wire = 'rgb(22 50 79 / 0.35)',
  on,
  step = 60,
  leaves,
  hanging = false,
  flowers = false,
  className = '',
}: {
  count?: number
  sag?: number
  wire?: string
  on?: number
  step?: number
  leaves?: { light: string; deep: string }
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
  const greens = leaves ?? { light: 'var(--color-sage)', deep: 'var(--color-olive)' }

  return (
    <svg aria-hidden viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className={`pointer-events-none absolute overflow-visible ${className}`}>
      <defs>
        <radialGradient id={`halo-${id}`}>
          <stop offset="0%" stopColor="#fff4d6" stopOpacity="0.95" />
          <stop offset="35%" stopColor="#ffcf7f" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#ffb85c" stopOpacity="0" />
        </radialGradient>
        {flowers && (
          <g id={`wildflower-${id}`}>
            <g fill="var(--color-ivory)" stroke="var(--color-champagne)" strokeWidth="0.65">
              {PETAL_ANGLES.map((turn) => <ellipse key={turn} cy="-6" rx="4" ry="6" transform={`rotate(${turn})`} />)}
            </g>
            <circle r="2.65" fill="var(--color-glow)" />
          </g>
        )}
      </defs>
      <path d={`M0 ${top} Q${control.x} ${control.y} ${W} ${top}`} fill="none" stroke={wire} strokeWidth="0.8" vectorEffect="non-scaling-stroke" />
      {/* Between every two bulbs a pair of leaves, one either side, growing along the wire like a vine. */}
      {leaves &&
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
      {bulbs.map((b, i) => {
        const drop = drops[i % drops.length]
        const y = b.y + 3 + drop
        // Each bulb keeps its own time (fixed per bulb, so the server and the browser agree):
        // 1.6 to 3.4 s a breath, started 0 to 2.8 s in, so the string never pulses as one.
        const pace = { '--t': `${1.6 + ((i * 37) % 19) / 10}s`, '--d': `${((i * 53) % 29) / 10}s` } as CSSProperties
        const light = (
          <>
            <circle cx={b.x} cy={y} r="11" fill={`url(#halo-${id})`} className="twinkle" style={pace} />
            <circle cx={b.x} cy={y} r="1.9" fill="#fff6df" className="twinkle-core" style={pace} />
          </>
        )
        return (
          <g key={i}>
            {drop > 0 && <path d={`M ${b.x} ${b.y} V ${y}`} stroke={wire} strokeWidth="0.75" vectorEffect="non-scaling-stroke" />}
            {on === undefined ? light : (
              <>
                <circle cx={b.x} cy={y} r="1.9" fill={wire} />
                <g className="ignite" style={{ '--on': `${on + i * step}ms` } as CSSProperties}>
                  {light}
                </g>
              </>
            )}
          </g>
        )
      })}
    </svg>
  )
}
