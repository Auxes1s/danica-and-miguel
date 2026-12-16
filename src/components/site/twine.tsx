import type { CSSProperties, ReactNode } from 'react'

/**
 * The engagement photos' twine, its pins and its pegs, shared by the home page's photo strip and
 * the RSVP's photo request: one look for every print the site hangs up.
 */

/** The twine itself: a gold cord with a dashed champagne twist. Draw it inside an <svg>. */
export function TwineCord({ d }: { d: string }) {
  return (
    <>
      <path d={d} fill="none" stroke="var(--color-gold)" strokeWidth="1.8" vectorEffect="non-scaling-stroke" />
      <path d={d} fill="none" stroke="var(--color-champagne)" strokeWidth="1.8" strokeOpacity="0.7" strokeDasharray="2.5 3.5" vectorEffect="non-scaling-stroke" />
    </>
  )
}

/** A brass pin holding one end of the twine, centred on (`left`, `top`). */
export function TwinePin({ left, top }: { left: string; top: number | string }) {
  return (
    <span
      aria-hidden
      className="pointer-events-none absolute grid size-3 -translate-1/2 place-items-center rounded-full border border-gold bg-champagne shadow-[0_1px_2px_rgb(60_40_20/0.3)]"
      style={{ left, top }}
    >
      <span className="size-1 rounded-full bg-[#8a6d4a]" />
    </span>
  )
}

/** A wooden peg, clipped over the top of a print (place it in a `relative` frame with `pt-3`). */
export function Peg() {
  return (
    <span aria-hidden className="absolute -top-3 left-1/2 z-10 h-8 w-3 -translate-x-1/2 rounded-[3px] bg-linear-to-r from-[#d9bb8f] to-[#b8956a] shadow-[0_1px_2px_rgb(60_40_20/0.3)]">
      <span className="absolute inset-y-1 left-1/2 w-px -translate-x-1/2 bg-[#8a6d4a]/50" />
    </span>
  )
}

/** An ivory print with a deep bottom border and a handwritten-style caption. `children` is the picture. */
export function Print({ caption, children, captionClassName = 'text-xl text-ink-soft', className = '', style }: {
  caption: ReactNode
  children: ReactNode
  captionClassName?: string
  className?: string
  style?: CSSProperties
}) {
  return (
    <figure className={`rounded-xs bg-[#fffdf8] p-2.5 pb-3.5 shadow-[0_14px_26px_-16px_rgb(22_50_79/0.5),0_2px_5px_rgb(22_50_79/0.08)] ${className}`} style={style}>
      {children}
      <figcaption className={`mt-3 text-center font-serif leading-none text-balance italic ${captionClassName}`}>{caption}</figcaption>
    </figure>
  )
}

/**
 * An empty print waiting for a photo: pale linen with a dashed edge. `filled` develops a warm
 * picture into it, slowly, the way a print comes up (opacity only).
 */
export function EmptyPicture({ filled = false, children }: { filled?: boolean; children?: ReactNode }) {
  return (
    <div className="relative isolate aspect-[4/5] overflow-hidden bg-linen">
      <div aria-hidden className="absolute inset-1.5 rounded-[2px] border border-dashed border-gold/55" />
      {children}
      <div
        aria-hidden
        className={`absolute inset-0 grid place-items-center transition-opacity duration-[2400ms] ease-(--ease-soft) ${filled ? 'opacity-100' : 'opacity-0'}`}
        style={{ background: 'radial-gradient(120% 90% at 28% 18%, #fff4d6 0%, #ffcf7f 22%, #a9cdee 62%, #0072bb 100%)' }}
      >
        <span className="text-2xl text-ivory [text-shadow:0_1px_3px_rgb(11_79_134/0.4)]">♥</span>
      </div>
    </div>
  )
}
