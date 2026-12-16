import type { CSSProperties } from 'react'

/**
 * A spray of warm sparks, out from the middle of its `relative` parent (the `spark` utility:
 * transform and opacity, and nothing at all under reduced motion). Mount it to play it once;
 * give it a new `key` to play it again.
 *
 * `count` sparks, `reach` px out at most, the first `delay` ms in.
 */
export function Sparks({ count = 9, reach = 62, delay = 0, className = '' }: { count?: number; reach?: number; delay?: number; className?: string }) {
  return (
    <span aria-hidden className={`pointer-events-none absolute top-1/2 left-1/2 ${className}`}>
      {Array.from({ length: count }, (_, i) => {
        const a = (i / count) * Math.PI * 2 + 0.3
        const r = reach * (0.6 + (i % 3) * 0.2)
        return (
          <span
            key={i}
            className="spark absolute -top-1.5 -left-1.5 size-3 rounded-full bg-[radial-gradient(circle,#fff4d6_0%,#ffcf7f_45%,rgb(255_184_92/0)_75%)]"
            style={{ '--x': `${Math.cos(a) * r}px`, '--y': `${Math.sin(a) * r}px`, '--d': `${delay + (i % 3) * 40}ms` } as CSSProperties}
          />
        )
      })}
    </span>
  )
}
