import { useId } from 'react'

/**
 * A string of warm fairy lights, draped across its box like a real one: a thin wire hanging in
 * a curve, small bulbs along it, each in a soft halo that breathes at its own pace. Inline SVG
 * with gradient fills, which the glass can see: a pane of glass over it bends the lights.
 *
 * `sag` is how far the middle hangs below the ends, as a share of the box's height.
 */
export function FairyLights({ count = 15, sag = 0.7, wire = 'rgb(22 50 79 / 0.35)', className = '' }: { count?: number; sag?: number; wire?: string; className?: string }) {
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
      {bulbs.map((b, i) => (
        <g key={i}>
          <circle cx={b.x} cy={b.y + 3} r="11" fill={`url(#halo-${id})`} className="twinkle" style={{ '--d': `${(i * 0.73) % 3.2}s` } as React.CSSProperties} />
          <circle cx={b.x} cy={b.y + 3} r="1.9" fill="#fff6df" />
        </g>
      ))}
    </svg>
  )
}
