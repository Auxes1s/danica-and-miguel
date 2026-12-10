import type { CSSProperties } from 'react'

/** The lights of the scene, as rgb triples: candle, rose, wine, champagne. */
const LIGHTS = {
  ember: '232 147 92',
  rose: '226 120 140',
  wine: '150 40 70',
  champagne: '233 211 166',
} as const

/**
 * A soft pool of light: a radial gradient, which the glass can see and bend (it can't see CSS
 * filters, so the softness is in the gradient, never a blur). Absolutely placed by `className`.
 */
export function Glow({ light, strength = 0.55, className = '', style }: { light: keyof typeof LIGHTS; strength?: number; className?: string; style?: CSSProperties }) {
  const c = LIGHTS[light]
  return (
    <span
      aria-hidden
      className={`pointer-events-none absolute rounded-full ${className}`}
      style={{ background: `radial-gradient(closest-side, rgb(${c} / ${strength}), rgb(${c} / ${strength * 0.45}) 45%, rgb(${c} / 0))`, ...style }}
    />
  )
}
