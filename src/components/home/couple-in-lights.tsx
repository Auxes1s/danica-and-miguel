import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'

import { watchLights } from '@/components/site/fairy-lights'
import { Glow } from '@/components/site/glow'
import { Sparks } from '@/components/site/sparks'
import { wedding } from '@/content/wedding'

const REDUCED_MOTION = '(prefers-reduced-motion: reduce)'
/** The drawing's box, in its own units: their feet stand on y = 0, and the box is centred on the two of them. */
const VIEW = { x: -74, y: -134, width: 120, height: 140 }
/** How far each leans in for a kiss (degrees), about the feet: just far enough for their heads to touch. */
const LEAN = 3.5
/** A kiss, in ms: the lean in, the moment their heads meet (the light), and when they start back. */
const KISS = { lean: 520, meet: 440, part: 900, back: 1100 }
/** Where their heads meet, as a share of the box: the sparks and the warm light start here. */
const MEET = { left: '60.5%', top: '13.2%' } satisfies CSSProperties
/** A bulb's halo and the bulb at its heart, as radii in the drawing's units. */
const HALO = 7.5
const BULB = 1.4
/** The colour of a lit bulb's glass, as on the garland: the wires are the same light, drawn thin. */
const LIT = '#fff6df'
/** The garland's flower: the turns of its five petals (as in `fairy-lights.tsx`). */
const PETAL_ANGLES = [0, 72, 144, 216, 288]

type Point = [x: number, y: number]
/**
 * Each of them is one thin wire bent into shape, like a drawing made with a sparkler: `wires` glow
 * along their length, `fine` lines are the wire alone, `head` is a hoop, `bulbs` sit along the
 * wires, `bloom` is one of the garland's flowers, and `feet` is where the figure stands (it leans
 * about that point, a little, for a kiss).
 */
type Figure = { feet: number; lean: number; wires: string[]; fine: string[]; head: { x: number; y: number; r: number }; bulbs: Point[]; bloom: { x: number; y: number; size: number; turn: number } }

/** Her: a slim bodice, a gown that sweeps out behind her to the floor, a veil, an arm down to his hand, a flower in her hair. */
const HER: Figure = {
  feet: -20,
  lean: LEAN,
  wires: [
    'M-10 -101.5C-11.3 -101.1 -16.2 -100.6 -18 -99C-19.8 -97.4 -21 -95.5 -21 -92C-21 -88.5 -18 -83 -18 -78C-18 -73 -18.8 -69 -21 -62C-23.2 -55 -26.8 -44.3 -31 -36C-35.2 -27.7 -41.5 -18 -46 -12C-50.5 -6 -60.3 -2.3 -58 0C-55.7 2.3 -40.5 1.5 -32 1.5C-23.5 1.5 -11 5.3 -7 0C-3 -5.3 -7.6 -20 -8 -30C-8.4 -40 -9.1 -52 -9.5 -60C-9.9 -68 -11 -72.7 -10.5 -78C-10 -83.3 -6.9 -88.5 -6.5 -92C-6.1 -95.5 -7.4 -97.4 -8 -99C-8.6 -100.6 -9.7 -101.1 -10 -101.5',
    'M-7.5 -96C-7.1 -93.3 -5.6 -86 -5.2 -80C-4.8 -74 -5 -63.3 -5 -60',
  ],
  fine: ['M-18 -115C-19.5 -113.2 -24.3 -109.8 -27 -104C-29.7 -98.2 -31.5 -89 -34 -80C-36.5 -71 -38.5 -60 -42 -50C-45.5 -40 -50.7 -27.8 -55 -20C-59.3 -12.2 -65.8 -5.8 -68 -3'],
  head: { x: -12.5, y: -110, r: 7.6 },
  bulbs: [[-19.5, -97.4], [-18, -76.8], [-22.9, -56.1], [-30.8, -36.4], [-41.7, -18.1], [-56.5, -3.1], [-40.9, 1.6], [-19.6, 2.6], [-5.4, -7.6], [-7.9, -28.7], [-9, -50], [-10.4, -71.2], [-6.5, -91.9], [-27.5, -102.8], [-35.8, -72.9], [-44.6, -43], [-58.1, -15], [-12.5, -117.6], [-5, -60]],
  bloom: { x: -19.5, y: -114.5, size: 0.5, turn: 20 },
}
/** Him: shoulders, a straight jacket with a lapel, two legs, an arm down to her hand, a flower on his lapel. */
const HIM: Figure = {
  feet: 13.5,
  lean: -LEAN,
  wires: [
    'M9 -113C7.7 -112.5 2.8 -111.8 1 -110C-0.8 -108.2 -1.8 -106.7 -2 -102C-2.2 -97.3 -0.8 -89.3 0 -82C0.8 -74.7 1.9 -67 2.5 -58C3.1 -49 3.3 -37.7 3.5 -28C3.8 -18.3 2.7 -4.7 4 0C5.3 4.7 10.1 4 11.5 0C12.9 -4 12.2 -16.2 12.5 -24C12.8 -31.8 13.1 -47 13.5 -47C13.9 -47 14.6 -31.8 15 -24C15.4 -16.2 14.6 -4 16 0C17.4 4 22.1 4.7 23.5 0C24.9 -4.7 24.2 -18.3 24.5 -28C24.8 -37.7 25 -49 25.5 -58C26 -67 26.8 -74.7 27.5 -82C28.2 -89.3 29.8 -97.3 29.5 -102C29.3 -106.7 28.4 -108.2 26 -110C23.6 -111.8 16.8 -112.5 15 -113',
    'M-1 -105C-1.5 -101.5 -3.5 -91.5 -4.2 -84C-4.9 -76.5 -4.9 -64 -5 -60',
  ],
  fine: ['M9 -113C9.6 -110.5 11.8 -102.5 12.5 -98C13.3 -93.5 13 -86 13.5 -86C14 -86 15.3 -93.5 15.5 -98C15.8 -102.5 15.1 -110.5 15 -113'],
  head: { x: 10.5, y: -122, r: 8 },
  bulbs: [[-1.9, -103.2], [1.3, -70.8], [3.3, -38.3], [3.4, -5.8], [12.4, -16.1], [13.8, -45.5], [15.1, -12.9], [24.4, -8.9], [24.9, -41.4], [26.7, -73.9], [28.9, -106.3], [10.5, -130]],
  bloom: { x: 4.5, y: -98, size: 0.3, turn: 40 },
}

/** A share of the box, short enough to print the same on the server and in the browser. */
const share = (part: number, whole: number) => `${+((part / whole) * 100).toFixed(3)}%`

/**
 * One of the two, as a box of their own over the room: the wire's drawing, and over it each bulb
 * as a small box that breathes like the garland's (a box of its own, so a phone fades it without
 * drawing the wire again). The whole box leans a little about the feet for a kiss: a slow CSS
 * turn, there and back, with no spring in it.
 */
function Drawn({ figure, leaning, first }: { figure: Figure; leaning: boolean; first: number }) {
  const { head, bloom } = figure
  const turn: CSSProperties = {
    transformOrigin: `${share(figure.feet - VIEW.x, VIEW.width)} ${share(-VIEW.y, VIEW.height)}`,
    rotate: `${leaning ? figure.lean : 0}deg`,
    transition: `rotate ${leaning ? KISS.lean : KISS.back}ms var(--ease-soft)`,
  }
  return (
    <span className="pointer-events-none absolute inset-0 block" style={turn}>
      <svg aria-hidden viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.width} ${VIEW.height}`} className="absolute inset-0 block size-full overflow-visible" fill="none" strokeLinecap="round" strokeLinejoin="round">
        {figure.fine.map((d) => (
          <path key={d} d={d} stroke={LIT} strokeOpacity="0.55" strokeWidth="0.8" />
        ))}
        {/* A wire that glows along its length without a blur: two wide, faint strokes under the thin one. */}
        {figure.wires.map((d) => (
          <g key={d}>
            <path d={d} stroke="var(--color-glow)" strokeOpacity="0.07" strokeWidth="8" />
            <path d={d} stroke="var(--color-glow)" strokeOpacity="0.16" strokeWidth="3.4" />
            <path d={d} stroke={LIT} strokeOpacity="0.9" strokeWidth="1" />
          </g>
        ))}
        <circle cx={head.x} cy={head.y} r={head.r} stroke="var(--color-glow)" strokeOpacity="0.16" strokeWidth="3.4" />
        <circle cx={head.x} cy={head.y} r={head.r} stroke={LIT} strokeOpacity="0.9" strokeWidth="1" />
        <g transform={`translate(${bloom.x} ${bloom.y}) rotate(${bloom.turn}) scale(${bloom.size})`}>
          <g fill="var(--color-ivory)" stroke="var(--color-champagne)" strokeWidth="0.65">
            {PETAL_ANGLES.map((angle) => (
              <ellipse key={angle} cy="-6" rx="4" ry="6" transform={`rotate(${angle})`} />
            ))}
          </g>
          <circle r="2.65" fill="var(--color-glow)" />
        </g>
      </svg>
      {figure.bulbs.map(([x, y], k) => {
        const i = first + k
        // Each bulb keeps its own time, as on the garland (fixed per bulb, so the server and the
        // browser agree), and they come on one after another once the two have arrived.
        const pace = { '--t': `${1.6 + ((i * 37) % 19) / 10}s`, '--d': `${((i * 53) % 29) / 10}s` } as CSSProperties
        const place = { left: share(x - HALO - VIEW.x, VIEW.width), top: share(y - HALO - VIEW.y, VIEW.height), width: share(HALO * 2, VIEW.width), height: share(HALO * 2, VIEW.height), '--on': `${1500 + i * 35}ms` } as CSSProperties
        return (
          <span key={i} className="ignite absolute" style={place}>
            <span className="fairy-halo twinkle absolute inset-0" style={pace} />
            <span className="twinkle-core absolute rounded-[50%] bg-[#fff6df]" style={{ ...pace, inset: share(HALO - BULB, HALO * 2) }} />
          </span>
        )
      })}
    </span>
  )
}

/**
 * Danica and Miguel, drawn in fairy lights: each of them one thin glowing wire with the garland's
 * warm bulbs along it, hand in hand, with one of its flowers in her hair and one on his lapel.
 * They are made of the same light as the string above them, and stand as still as it hangs: the
 * bulbs breathe, each at its own pace, and nothing else moves until a visitor taps them (or
 * presses Enter). Then they lean in, slowly and only a little, their heads touch with a spray of
 * warm sparks and a swell of light, and they stand back up. `onKiss` tells the page each time
 * their heads meet. `className` sizes and places them: give it a height, and the width follows.
 *
 * Under reduced motion they never lean, and a kiss is only the light. Off screen, the bulbs pause.
 */
export function CoupleInLights({ onKiss, className = '', style }: { onKiss?: () => void; className?: string; style?: CSSProperties }) {
  const { first, second } = wedding.couple
  const [leaning, setLeaning] = useState(false)
  const [kisses, setKisses] = useState(0)
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])
  const kissed = useRef(onKiss)
  useEffect(() => {
    kissed.current = onKiss
  }, [onKiss])
  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  const meet = useCallback(() => {
    setKisses((n) => n + 1)
    kissed.current?.()
  }, [])
  const kiss = () => {
    // One kiss at a time: a tap while they are leaning in changes nothing.
    if (leaning) return
    if (window.matchMedia(REDUCED_MOTION).matches) {
      meet()
      return
    }
    setLeaning(true)
    timers.current = [setTimeout(meet, KISS.meet), setTimeout(() => setLeaning(false), KISS.part)]
  }

  return (
    <button
      ref={watchLights}
      type="button"
      aria-label={`${first} and ${second}, drawn in fairy lights. Tap them for a kiss.`}
      className={`relative cursor-pointer touch-manipulation rounded-xs select-none [-webkit-touch-callout:none] focus-visible:outline-offset-4 focus-visible:outline-ivory ${className}`}
      style={{ aspectRatio: `${VIEW.width} / ${VIEW.height}`, ...style }}
      onClick={kiss}
    >
      {/* The light the two of them give off, and the swell of it when their heads meet. */}
      <Glow light="warm" strength={0.16} className="-inset-x-[28%] -inset-y-[10%]" />
      {kisses > 0 && <Glow key={kisses} light="warm" strength={0.5} className="swell size-28 -translate-1/2" style={MEET} />}
      <Drawn figure={HIM} leaning={leaning} first={HER.bulbs.length} />
      <Drawn figure={HER} leaning={leaning} first={0} />
      <span aria-hidden className="pointer-events-none absolute" style={MEET}>
        {kisses > 0 && <Sparks key={kisses} count={11} reach={52} />}
      </span>
    </button>
  )
}
