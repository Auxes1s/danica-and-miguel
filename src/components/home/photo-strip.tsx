import { wedding } from '@/content/wedding'

import { Heading } from './heading'

/**
 * PLACEHOLDERS: soft colours standing in for the engagement photos, in the theme's lights (warm
 * light, greenery, sky, French Blue). Put each photo in public/ and an <img> in place of its colour.
 */
const STANDINS = [
  'radial-gradient(120% 90% at 28% 18%, #fff4d6 0%, #ffcf7f 20%, #a9cdee 60%, #0072bb 100%)',
  'linear-gradient(165deg, #eef1e6 0%, #b9c9a6 48%, #7f9663 100%)',
  'radial-gradient(110% 85% at 70% 22%, #fbf8f1 0%, #a9cdee 48%, #0b4f86 100%)',
  'radial-gradient(95% 75% at 45% 32%, #fff6df 0%, #ffcf7f 34%, #c9a87c 74%, #8a6d4a 100%)',
  'linear-gradient(200deg, #a9cdee 0%, #0072bb 55%, #0b4f86 100%)',
]
/** Each frame hangs a little askew from its peg. */
const TILT = [-3, 2.4, -1.8, 3, -2.2]

// The strip in px: a frame's width, the gap between frames, the strip's side padding, and the
// twine: hooked at `HOOK` between the frames, sagging to `LOW` where each frame is pegged.
const FRAME = 200
const GAP = 20
const PAD = 24
const HOOK = 6
const LOW = 30

/**
 * Engagement photos, pegged along a length of twine on a band of linen: swipe along the line.
 * No glass here, so the frames may hang askew (the glass can't see a rotation).
 */
export function PhotoStrip() {
  const n = wedding.photos.length
  const width = 2 * PAD + n * FRAME + (n - 1) * GAP
  const center = (k: number) => PAD + k * (FRAME + GAP) + FRAME / 2
  const hook = (k: number) => (k === 0 ? 0 : k === n ? width : PAD + k * (FRAME + GAP) - GAP / 2)
  const twine = `M0 ${HOOK} ` + wedding.photos.map((_, k) => `Q${center(k)} ${2 * LOW - HOOK} ${hook(k + 1)} ${HOOK}`).join(' ')
  return (
    <section data-tint="#f2ece0" aria-labelledby="photos" className="linen-weave mt-20 pt-14 pb-6">
      <div className="px-6">
        <Heading id="photos" eyebrow="Engagement photos">
          A few <em className="text-ink">favourites</em>
        </Heading>
      </div>
      <div
        role="region"
        aria-label="Engagement photos"
        tabIndex={0}
        className="reveal mt-6 snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        <div className="relative w-max">
          <svg aria-hidden width={width} height={LOW * 2} viewBox={`0 0 ${width} ${LOW * 2}`} className="pointer-events-none absolute top-0 left-0">
            {/* Twine: a brown cord, its twist picked out in a paler dash. */}
            <path d={twine} fill="none" stroke="#a8875e" strokeWidth="1.8" />
            <path d={twine} fill="none" stroke="#dcc6a0" strokeWidth="1.8" strokeDasharray="2.5 3.5" />
          </svg>
          <ul className="flex gap-5 px-6 pb-12" style={{ paddingTop: LOW }}>
            {wedding.photos.map((photo, i) => (
              <li key={photo.id} className="relative shrink-0 snap-center" style={{ width: FRAME, rotate: `${TILT[i % TILT.length]}deg`, transformOrigin: '50% 0' }}>
                {/* A wooden peg on the twine. */}
                <span aria-hidden className="absolute -top-3.5 left-1/2 z-10 h-8 w-3 -translate-x-1/2 rounded-[3px] bg-linear-to-r from-[#d9bb8f] to-[#b8956a] shadow-[0_1px_2px_rgb(60_40_20/0.3)]">
                  <span className="absolute inset-y-1 left-1/2 w-px -translate-x-1/2 bg-[#8a6d4a]/50" />
                </span>
                <figure className="bg-[#fffdf8] p-2.5 pb-3.5 shadow-[0_14px_26px_-16px_rgb(22_50_79/0.5),0_2px_5px_rgb(22_50_79/0.08)]">
                  <div aria-hidden className="aspect-[4/5]" style={{ background: STANDINS[i % STANDINS.length] }} />
                  <figcaption className="mt-3 text-center font-serif text-xl leading-none text-ink-soft italic">{photo.caption}</figcaption>
                </figure>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}
