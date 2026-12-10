import { useId, type CSSProperties } from 'react'

/**
 * A string of warm fairy lights, draped across its box like a real one: a thin wire hanging in
 * a curve, small bulbs along it, each in a soft halo that breathes at its own pace. Inline SVG
 * with gradient fills, which the glass can see: a pane of glass over it bends the lights.
 *
 * `sag` is how far the middle hangs below the ends, as a share of the box's height.
 * `on` switches the string on as the page opens: `on` ms in, the bulbs light one after another
 * along the wire, `step` ms apart (opacity only). Left out, the lights are on from the start.
 * `leaves` twines greenery along the wire, in two greens: a garland.
 */
export function FairyLights({
  count = 15,
  sag = 0.7,
  wire = 'rgb(22 50 79 / 0.35)',
  on,
  step = 60,
  leaves,
  className = '',
}: {
  count?: number
  sag?: number
  wire?: string
  on?: number
  step?: number
  leaves?: { light: string; deep: string }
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
  return (
    <svg aria-hidden viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className={`pointer-events-none absolute overflow-visible ${className}`}>
      <defs>
        <radialGradient id={`halo-${id}`}>
          <stop offset="0%" stopColor="#fff4d6" stopOpacity="0.95" />
          <stop offset="35%" stopColor="#ffcf7f" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#ffb85c" stopOpacity="0" />
        </radialGradient>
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
              d="M0 0 C7 -9 21 -9 28 0 C21 9 7 9 0 0Z"
              fill={(i + k) % 3 ? leaves.light : leaves.deep}
              opacity="0.92"
              transform={`translate(${p.x} ${p.y}) rotate(${angle(t) + (above ? -38 : 34)}) scale(${above ? 0.5 : 0.42})`}
            />
          )
        })}
      {bulbs.map((b, i) => {
        // Each bulb keeps its own time (fixed per bulb, so the server and the browser agree):
        // 1.6 to 3.4 s a breath, started 0 to 2.8 s in, so the string never pulses as one.
        const pace = { '--t': `${1.6 + ((i * 37) % 19) / 10}s`, '--d': `${((i * 53) % 29) / 10}s` } as CSSProperties
        const light = (
          <>
            <circle cx={b.x} cy={b.y + 3} r="11" fill={`url(#halo-${id})`} className="twinkle" style={pace} />
            <circle cx={b.x} cy={b.y + 3} r="1.9" fill="#fff6df" className="twinkle-core" style={pace} />
          </>
        )
        if (on === undefined) return <g key={i}>{light}</g>
        // Unlit, a bulb is a bead of glass on the wire; lit, its light fades up over it.
        return (
          <g key={i}>
            <circle cx={b.x} cy={b.y + 3} r="1.9" fill={wire} />
            <g className="ignite" style={{ '--on': `${on + i * step}ms` } as CSSProperties}>
              {light}
            </g>
          </g>
        )
      })}
    </svg>
  )
}
