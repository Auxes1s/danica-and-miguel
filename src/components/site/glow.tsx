import type { CSSProperties } from 'react'

/** The lights of the scene, as rgb triples: French Blue, its pale sky, the warm of fairy lights, and greenery. */
const LIGHTS = {
  french: '0 114 187',
  sky: '169 205 238',
  warm: '255 207 127',
  sage: '154 171 138',
} as const

/**
 * A soft pool of light: a radial gradient, which the glass can see and bend (it can't see CSS
 * filters, so the softness is in the gradient, never a blur). Absolutely placed by `className`.
 *
 * Only for light that has a source: the warmth behind a string of fairy lights at dusk (the
 * hero, the closing, the couple drawn in lights) or a moment (their kiss). Never as a pool of colour on paper:
 * the backdrops are ivory, linen, French Blue and photographs (CLAUDE.md, "One look").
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
