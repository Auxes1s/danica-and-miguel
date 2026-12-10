/**
 * A sprig of greenery, drawn with a few strokes: a curving stem and almond leaves along it, in
 * two greens. Inline SVG, which the glass can see. `flip` mirrors it (inside the drawing: the
 * glass can't see CSS transforms like a mirror or a rotation).
 */
const LEAVES = [
  { x: 18, y: 108, r: -28, s: 1 },
  { x: 30, y: 88, r: 42, s: 0.95 },
  { x: 44, y: 70, r: -20, s: 0.9 },
  { x: 58, y: 52, r: 50, s: 0.85 },
  { x: 72, y: 36, r: -12, s: 0.78 },
  { x: 86, y: 22, r: 58, s: 0.7 },
  { x: 100, y: 10, r: 10, s: 0.6 },
]

export function Sprig({ flip = false, light = '#9aab8a', deep = '#5d6f45', className = '' }: { flip?: boolean; light?: string; deep?: string; className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 120 130" className={`pointer-events-none absolute ${className}`}>
      <g transform={flip ? 'translate(120 0) scale(-1 1)' : undefined}>
        <path d="M6 128 C30 96 60 56 112 4" fill="none" stroke={deep} strokeWidth="1.6" strokeLinecap="round" />
        {LEAVES.map((leaf, i) => (
          <path
            key={i}
            d="M0 0 C7 -9 21 -9 28 0 C21 9 7 9 0 0Z"
            fill={i % 2 ? light : deep}
            opacity={i % 2 ? 0.95 : 0.85}
            transform={`translate(${leaf.x} ${leaf.y}) rotate(${leaf.r - 48}) scale(${leaf.s})`}
          />
        ))}
      </g>
    </svg>
  )
}
