import { useCallback, useEffect, useId, useRef, useState, type CSSProperties } from 'react'

import { watchLights } from '@/components/site/fairy-lights'
import { Glow } from '@/components/site/glow'
import { Sparks } from '@/components/site/sparks'
import { wedding } from '@/content/wedding'
import { GREENS_ON_BLUE } from '@/lib/palette'

const REDUCED_MOTION = '(prefers-reduced-motion: reduce)'
/** The drawing's box, in its own units: their feet stand on y = 0, and the box's centre line runs between the two of them, so they stand on the page's own centre line (her train and the ground run on outside it). */
const VIEW = { x: -74, y: -127, width: 120, height: 132 }
/** How far each leans in for a kiss (degrees), about the feet: just far enough for their heads to touch. */
const LEAN = 3.5
/** A kiss, in ms: the lean in, the moment their heads meet (the light), and when they start back. */
const KISS = { lean: 520, meet: 440, part: 900, back: 1100 }
/** Where their heads meet, as a share of the box: the sparks and the warm light start here. */
const MEET = { left: '49.4%', top: '15.6%' } satisfies CSSProperties
/** A bulb's halo and the bulb at its heart, as radii in the drawing's units. */
const HALO = 7.5
const BULB = 1.4
/** The colour of a lit bulb's glass, as on the garland: the wires are the same light, drawn thin. */
const LIT = '#fff6df'
/** The garland's flower and leaf (as in `fairy-lights.tsx`): the turns of its five petals, and a leaf lying along x. */
const PETAL_ANGLES = [0, 72, 144, 216, 288]
const LEAF = 'M0 0 C7 -9 21 -9 28 0 C21 9 7 9 0 0Z'

type Point = [x: number, y: number]
/**
 * Each of them is a thin wire bent into shape, like a drawing made with a sparkler, in their own
 * proportions: `wires` glow along their length, `fine` lines are the wire alone, `sheer` are
 * shapes filled with the faintest light (her veil, and her gown, so she reads as the one in white), `hoops` are the head (an oval, turned a little
 * toward the other), `bulbs` sit along the wires, `blooms` are the garland's flowers (in her hair, her bouquet, his lapel), and
 * `feet` is where the figure stands (it leans about that point, a little, for a kiss).
 */
type Figure = { feet: number; lean: number; wires: string[]; fine: string[]; sheer: { d: string; light: number }[]; hoops: { x: number; y: number; rx: number; ry: number; turn: number }[]; bulbs: Point[]; blooms: { x: number; y: number; size: number; turn: number }[] }

/** Her, standing tall and turned a little to him: a fitted bodice, a full skirt that sweeps into a short train, her hair down to her shoulders with a flower in it, a veil falling behind her, a bouquet at her waist and her other hand in his. */
const HER: Figure = {
  feet: -27,
  lean: LEAN,
  wires: [
    'M-25.8 -88.6C-25 -88.4 -21.4 -88.5 -20.8 -87.3C-20.2 -86.1 -21.6 -83.8 -22.2 -81.5C-22.8 -79.2 -24.5 -76.5 -24.2 -73.5C-23.9 -70.5 -21.4 -67.8 -20.2 -63.5C-19 -59.3 -17.7 -53.6 -16.8 -48C-15.9 -42.4 -15.3 -36 -14.7 -30C-14.1 -24 -13.8 -16.7 -13.5 -12C-13.3 -7.3 -13 -4.2 -13.2 -2C-13.4 0.1 -12 0.3 -14.8 0.9C-17.6 1.5 -24.3 1.5 -30 1.6C-35.7 1.7 -43.3 1.5 -49 1.3C-54.8 1.1 -63.2 1.6 -64.5 0.5C-65.8 -0.6 -59.1 -2.1 -57 -5C-54.9 -7.9 -53.5 -12.3 -52 -17C-50.5 -21.7 -49.2 -27.7 -47.8 -33C-46.4 -38.3 -45 -43.9 -43.4 -49C-41.8 -54.1 -39.9 -59.4 -38 -63.5C-36.1 -67.6 -32.5 -70.5 -31.8 -73.5C-31.1 -76.5 -33.3 -79.2 -33.9 -81.5C-34.5 -83.8 -36 -86.1 -35.3 -87.3C-34.5 -88.5 -30.4 -88.4 -29.4 -88.6',
    'M-21 -87C-20.7 -85.2 -19.9 -79.2 -19.2 -76C-18.5 -72.8 -17.5 -70.3 -16.6 -68C-15.7 -65.8 -14.4 -63.4 -14 -62.5',
    'M-35.2 -87C-35.6 -85.6 -37.6 -80.8 -37.6 -78.5C-37.6 -76.2 -36.6 -74 -35.4 -73C-34.2 -72 -31.1 -72.4 -30.2 -72.3',
  ],
  fine: [
    'M-30 -106.5C-31.1 -105.4 -34.7 -103.1 -36.6 -100C-38.5 -96.9 -39.9 -93 -41.4 -88C-42.9 -83 -44.1 -76.3 -45.5 -70C-46.9 -63.7 -48.4 -56.7 -50 -50C-51.6 -43.3 -53.3 -36.2 -55 -30C-56.8 -23.8 -58.6 -17.5 -60.5 -13C-62.4 -8.5 -65.5 -4.7 -66.5 -3',
    'M-30.7 -104C-31 -103.2 -32.3 -100.8 -32.8 -99C-33.3 -97.3 -33.3 -95.1 -33.4 -93.5C-33.5 -91.9 -33.1 -89.9 -33.1 -89.2',
    'M-18.5 -104.5C-18.2 -103.7 -16.9 -101.3 -16.7 -99.5C-16.5 -97.8 -16.7 -95.7 -17.1 -94C-17.5 -92.3 -18.6 -90.2 -18.9 -89.4',
    'M-27.2 -93.2C-27.6 -92.4 -29 -89.4 -29.4 -88.6',
    'M-24 -92.9C-24.3 -92.2 -25.5 -89.3 -25.8 -88.6',
    'M-33.9 -82.5C-33.4 -82.8 -31.6 -84.6 -30.6 -84.6C-29.6 -84.6 -28.9 -82.6 -28 -82.6C-27.1 -82.6 -26.4 -84.6 -25.4 -84.6C-24.4 -84.6 -22.7 -82.8 -22.2 -82.5',
  ],
  sheer: [
    { d: 'M-30 -106.5C-31.1 -105.4 -34.7 -103.1 -36.6 -100C-38.5 -96.9 -39.9 -93 -41.4 -88C-42.9 -83 -44.1 -76.3 -45.5 -70C-46.9 -63.7 -48.4 -56.7 -50 -50C-51.6 -43.3 -53.3 -36.2 -55 -30C-56.8 -23.8 -58.6 -17.5 -60.5 -13C-62.4 -8.5 -67.1 -4.3 -66.5 -3C-65.9 -1.7 -59.4 -2.7 -57 -5C-54.6 -7.3 -53.5 -12.3 -52 -17C-50.5 -21.7 -49.2 -27.7 -47.8 -33C-46.4 -38.3 -45 -43.9 -43.4 -49C-41.8 -54.1 -39.9 -59.4 -38 -63.5C-36.1 -67.6 -32.5 -70.5 -31.8 -73.5C-31.1 -76.5 -33.3 -79.2 -33.9 -81.5C-34.5 -83.8 -35.4 -85.3 -35.3 -87.3C-35.2 -89.3 -33.8 -91.5 -33.4 -93.5C-33 -95.5 -33.3 -97.3 -32.8 -99C-32.3 -100.8 -31 -103.2 -30.7 -104Z', light: 0.09 },
    { d: 'M-25.8 -88.6C-25 -88.4 -21.4 -88.5 -20.8 -87.3C-20.2 -86.1 -21.6 -83.8 -22.2 -81.5C-22.8 -79.2 -24.5 -76.5 -24.2 -73.5C-23.9 -70.5 -21.4 -67.8 -20.2 -63.5C-19 -59.3 -17.7 -53.6 -16.8 -48C-15.9 -42.4 -15.3 -36 -14.7 -30C-14.1 -24 -13.8 -16.7 -13.5 -12C-13.3 -7.3 -13 -4.2 -13.2 -2C-13.4 0.1 -12 0.3 -14.8 0.9C-17.6 1.5 -24.3 1.5 -30 1.6C-35.7 1.7 -43.3 1.5 -49 1.3C-54.8 1.1 -63.2 1.6 -64.5 0.5C-65.8 -0.6 -59.1 -2.1 -57 -5C-54.9 -7.9 -53.5 -12.3 -52 -17C-50.5 -21.7 -49.2 -27.7 -47.8 -33C-46.4 -38.3 -45 -43.9 -43.4 -49C-41.8 -54.1 -39.9 -59.4 -38 -63.5C-36.1 -67.6 -32.5 -70.5 -31.8 -73.5C-31.1 -76.5 -33.3 -79.2 -33.9 -81.5C-34.5 -83.8 -36 -86.1 -35.3 -87.3C-34.5 -88.5 -30.4 -88.4 -29.4 -88.6Z', light: 0.06 },
  ],
  hoops: [{ x: -24.5, y: -100.5, rx: 7, ry: 7.7, turn: 10 }],
  bulbs: [[-20.8, -87.3], [-20.2, -63.5], [-16.8, -48], [-13.8, -17], [-30, 1.6], [-49, 1.3], [-64.5, 0.5], [-52, -17], [-43.4, -49], [-35.3, -87.3], [-23.2, -108.1], [-41.4, -88], [-50, -50], [-60.5, -13], [-37.6, -78.5]],
  blooms: [{ x: -30.1, y: -106.8, size: 0.4, turn: 20 }, { x: -28.3, y: -73.2, size: 0.42, turn: 10 }, { x: -25.2, y: -71.2, size: 0.3, turn: 50 }, { x: -30.6, y: -70.2, size: 0.27, turn: 80 }],
}
/** Him, beside her and turned a little to her: a little taller and broader, in a jacket with a flower on the lapel, one hand in hers. */
const HIM: Figure = {
  feet: 0,
  lean: -LEAN,
  wires: [
    'M-2.6 -102.6C-3.8 -102.4 -8.8 -102.7 -9.8 -101.3C-10.8 -99.9 -8.9 -97.9 -8.4 -94C-7.9 -90.1 -7.1 -83.3 -6.8 -78C-6.5 -72.7 -6.7 -69.3 -6.6 -62C-6.5 -54.7 -6.2 -43.3 -6 -34C-5.8 -24.7 -5.3 -11.2 -5.6 -6C-5.9 -0.8 -7.3 -3.7 -7.6 -2.6C-7.9 -1.5 -8.6 0 -7.6 0.5C-6.6 1 -2.4 1.4 -1.4 0.5C-0.4 -0.4 -1.5 0.4 -1.4 -5C-1.3 -10.4 -0.8 -23.7 -0.6 -32C-0.4 -40.3 -0.2 -55 0 -55C0.2 -55 0.4 -40.3 0.6 -32C0.8 -23.7 1.3 -10.4 1.4 -5C1.5 0.4 0.4 -0.4 1.4 0.5C2.4 1.4 6.6 1 7.6 0.5C8.6 0 7.9 -1.5 7.6 -2.6C7.3 -3.7 5.9 -0.8 5.6 -6C5.3 -11.2 5.8 -24.7 6 -34C6.2 -43.3 6.5 -54.7 6.6 -62C6.7 -69.3 6.5 -72.7 6.8 -78C7.1 -83.3 7.9 -90.1 8.4 -94C8.9 -97.9 10.8 -99.9 9.8 -101.3C8.8 -102.7 3.8 -102.4 2.6 -102.6',
    'M-10.4 -100.8C-10.6 -98.3 -11.1 -90.6 -11.4 -86C-11.7 -81.4 -11.6 -76.9 -12 -73C-12.4 -69.1 -13.7 -64.3 -14 -62.5',
    'M10.4 -100.8C10.7 -98.3 12.1 -90.5 12.4 -86C12.7 -81.5 12.5 -77.6 12.2 -74C11.9 -70.4 11 -66.1 10.8 -64.5',
  ],
  fine: [
    'M-6.6 -62C-5.5 -61.8 -2.2 -60.6 0 -60.6C2.2 -60.6 5.5 -61.8 6.6 -62',
    'M-4.8 -106.4C-4.4 -105.8 -3 -103.2 -2.6 -102.6',
    'M-0.6 -105.7C-0.1 -105.2 2.1 -103.1 2.6 -102.6',
    'M-2.8 -102.5C-2.5 -101.1 -1.3 -96.5 -0.8 -94C-0.3 -91.5 -0.1 -88.6 0 -87.5',
    'M2.2 -102.5C2 -101.1 1.3 -96.5 0.9 -94C0.5 -91.5 0.2 -88.6 0 -87.5',
  ],
  sheer: [],
  hoops: [{ x: -3.5, y: -114, rx: 7.9, ry: 8.75, turn: -10 }],
  bulbs: [[-9.8, -101.3], [9.8, -101.3], [-6.8, -78], [6.8, -78], [-6, -34], [6, -34], [-7.6, 0.5], [7.6, 0.5], [-5, -122.6], [-14, -62.5]],
  blooms: [{ x: -5.2, y: -94.5, size: 0.3, turn: 40 }],
}

/**
 * The ground at their feet, in the drawing's units (y = 0 is the ground): `trails` are the string
 * running away to either side, fading between `from` and `to` (x); `leaves` are the garland's
 * leaves along it (x, y, turn, size, deep green or light, how faint); `bunches` are its little
 * bunches of wildflowers (x, y, size: negative mirrors one); `bulbs` are its lights (x, y, size);
 * `pool` is the light that lies on the ground under them.
 */
const GROUND = {
  trails: [
    { d: 'M-56 1C-58.8 1.2 -67.3 2.4 -73 2.4C-78.7 2.4 -84.3 0.8 -90 0.9C-95.7 1 -101.3 2.7 -107 2.8C-112.7 2.9 -118.3 1.3 -124 1.3C-129.7 1.3 -135.3 3 -141 3C-146.7 3 -152.3 1.7 -158 1.6C-163.7 1.5 -169.3 2.7 -175 2.6C-180.7 2.5 -186.3 1.1 -192 1.1C-197.7 1.2 -203.3 2.8 -209 2.9C-214.7 3 -223.2 2 -226 1.8', from: -90, to: -226 },
    { d: 'M9 1C11.9 1.2 20.5 2.4 26.2 2.4C31.9 2.4 37.7 0.8 43.4 0.9C49.1 1 54.8 2.7 60.5 2.8C66.2 2.9 72 1.3 77.7 1.3C83.4 1.3 89.2 3 94.9 3C100.6 3 106.4 1.7 112.1 1.6C117.8 1.5 123.6 2.7 129.3 2.6C135 2.5 140.8 1.1 146.5 1.1C152.2 1.2 157.9 2.8 163.6 2.9C169.3 3 175.1 2.1 180.8 1.8C186.5 1.5 195.1 1.1 198 1', from: 62, to: 198 },
  ],
  leaves: [
    [-66, 1.8, -142, 0.62, 0, 0.92], [-76, 2.4, -30, 0.52, 1, 0.91], [-106, 2.8, -150, 0.6, 1, 0.84], [-112, 2.6, -28, 0.54, 0, 0.82], [-126, 1.6, 170, 0.44, 1, 0.77], [-140, 2.6, -144, 0.56, 0, 0.71], [-147, 3, -36, 0.48, 1, 0.68], [-166, 2.2, -152, 0.5, 0, 0.58], [-174, 2.6, -24, 0.44, 1, 0.54], [-192, 1.6, -146, 0.46, 1, 0.44], [-200, 2.6, -34, 0.4, 0, 0.39], [-216, 2, -150, 0.38, 0, 0.29],
    [15, 2.2, -150, 0.5, 1, 0.92], [24, 1.6, -34, 0.56, 0, 0.92], [36, 1.8, -38, 0.62, 0, 0.92], [46, 2.2, -150, 0.52, 1, 0.9], [76, 2.8, -30, 0.6, 1, 0.83], [83, 2.6, -152, 0.54, 0, 0.81], [96, 1.6, 10, 0.44, 1, 0.76], [110, 2.6, -36, 0.56, 0, 0.7], [117, 3, -144, 0.48, 1, 0.67], [136, 2.2, -28, 0.5, 0, 0.57], [144, 2.6, -156, 0.44, 1, 0.53], [162, 1.6, -34, 0.46, 1, 0.43], [170, 2.6, -146, 0.4, 0, 0.38], [186, 2, -30, 0.38, 0, 0.28],
  ],
  bunches: [[-90, 1.4, 0.8], [60, 1.4, -0.68], [-182, 2, -0.5], [154, 2, 0.5]],
  bulbs: [[-73, 2.4, 1], [-99, 1.3, 0.97], [-124, 1.6, 0.91], [-158, 2.9, 0.81], [-192, 1.6, 0.66], [26.2, 2.4, 1], [60.5, 2.8, 0.97], [94.9, 3, 0.91], [129.3, 2.6, 0.81], [163.6, 2.9, 0.66]],
  pool: { x: -14, y: 2, rx: 170, ry: 26 },
} as const

/**
 * The same ground carried on, for a window wider than a phone: past the ends of the strings above,
 * at full strength, until it fades at `FAR.end` (beyond the edges of most screens). It takes up
 * where the drawn part leaves off; its places repeat with small shifts, so no two stretches match.
 */
const FAR = { from: 200, end: 480 }
const far = (() => {
  const wave = (x: number) => +(2 + 0.95 * Math.sin(x / 9.2)).toFixed(2)
  const steps = (gap: number, start: number) => Array.from({ length: Math.floor((FAR.end - start) / gap) }, (_, i) => ({ i, x: start + i * gap + ((i * 7) % 5) - 2 }))
  const fade = (x: number) => +Math.min(1, (FAR.end - x) / 90).toFixed(2)
  return {
    wire: `M90 ${wave(90)}` + Array.from({ length: (FAR.end - 90) / 10 }, (_, i) => `L${100 + i * 10} ${wave(100 + i * 10)}`).join(''),
    leaves: steps(17, FAR.from).map(({ i, x }) => ({ x, y: wave(x), turn: i % 2 ? -32 - (i % 3) * 4 : -148 + (i % 3) * 5, size: 0.46 + ((i * 5) % 4) * 0.05, deep: i % 3 !== 1, light: 0.9 * fade(x) })),
    bunches: steps(94, 246).map(({ i, x }) => ({ x, y: 1.6, size: i % 2 ? -0.56 : 0.74, light: fade(x) })),
    bulbs: steps(34, FAR.from + 8).map(({ x }) => ({ x, y: wave(x), size: +(0.95 * fade(x)).toFixed(2) })),
  }
})()

/** A share of the box, short enough to print the same on the server and in the browser. */
const share = (part: number, whole: number) => `${+((part / whole) * 100).toFixed(3)}%`

/**
 * One of the two, as a box of their own over the room: the wire's drawing, and over it each bulb
 * as a small box that breathes like the garland's (a box of its own, so a phone fades it without
 * drawing the wire again). The whole box leans a little about the feet for a kiss: a slow CSS
 * turn, there and back, with no spring in it.
 */
function Drawn({ figure, leaning, first }: { figure: Figure; leaning: boolean; first: number }) {
  const turn: CSSProperties = {
    transformOrigin: `${share(figure.feet - VIEW.x, VIEW.width)} ${share(-VIEW.y, VIEW.height)}`,
    rotate: `${leaning ? figure.lean : 0}deg`,
    transition: `rotate ${leaning ? KISS.lean : KISS.back}ms var(--ease-soft)`,
  }
  return (
    <span className="pointer-events-none absolute inset-0 block" style={turn}>
      <svg aria-hidden viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.width} ${VIEW.height}`} className="absolute inset-0 block size-full overflow-visible" fill="none" strokeLinecap="round" strokeLinejoin="round">
        {figure.sheer.map(({ d, light }) => (
          <path key={d} d={d} fill="var(--color-ivory)" fillOpacity={light} />
        ))}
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
        {figure.hoops.map((hoop) => (
          <g key={hoop.x} transform={`rotate(${hoop.turn} ${hoop.x} ${hoop.y})`}>
            <ellipse cx={hoop.x} cy={hoop.y} rx={hoop.rx} ry={hoop.ry} stroke="var(--color-glow)" strokeOpacity="0.16" strokeWidth="3.4" />
            <ellipse cx={hoop.x} cy={hoop.y} rx={hoop.rx} ry={hoop.ry} stroke={LIT} strokeOpacity="0.9" strokeWidth="1" />
          </g>
        ))}
        {figure.blooms.map((bloom) => (
          <g key={bloom.x} transform={`translate(${bloom.x} ${bloom.y}) rotate(${bloom.turn}) scale(${bloom.size})`}>
            <Bloom />
          </g>
        ))}
      </svg>
      {figure.bulbs.map(([x, y], k) => (
        <Bulb key={k} x={x} y={y} i={first + k} />
      ))}
    </span>
  )
}

/** One of the garland's flowers, about its own centre. */
function Bloom() {
  return (
    <>
      <g fill="var(--color-ivory)" stroke="var(--color-champagne)" strokeWidth="0.65">
        {PETAL_ANGLES.map((angle) => (
          <ellipse key={angle} cy="-6" rx="4" ry="6" transform={`rotate(${angle})`} />
        ))}
      </g>
      <circle r="2.65" fill="var(--color-glow)" />
    </>
  )
}

/** A little bunch of the garland's wildflowers, growing up from the string (a negative size mirrors it). */
function Bunch({ x, y, size, light }: { x: number; y: number; size: number; light?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size} ${Math.abs(size)})`} opacity={light}>
      <path d="M0 0C-6-5-14-8-17-17M0 0C7-2 13-5 18-13" stroke={GREENS_ON_BLUE.light} strokeWidth="1.3" />
      <path d={LEAF} fill={GREENS_ON_BLUE.deep} transform="translate(-6 -5) rotate(-142) scale(.46)" />
      <path d={LEAF} fill={GREENS_ON_BLUE.light} transform="translate(4 -2) rotate(24) scale(.5)" />
      <g transform="translate(-17 -17) rotate(10)">
        <Bloom />
      </g>
      <g transform="translate(18 -13) rotate(32) scale(.67)" opacity="0.92">
        <Bloom />
      </g>
    </g>
  )
}

/**
 * One bulb, at a place in the drawing: a small box of its own with the garland's halo and glass.
 * Each keeps its own time, as on the garland (fixed per bulb, so the server and the browser
 * agree), and they come on one after another once the two have arrived. `size` makes a far one
 * smaller.
 */
function Bulb({ x, y, i, size = 1 }: { x: number; y: number; i: number; size?: number }) {
  const halo = HALO * size
  const pace = { '--t': `${1.6 + ((i * 37) % 19) / 10}s`, '--d': `${((i * 53) % 29) / 10}s` } as CSSProperties
  const place = { left: share(x - halo - VIEW.x, VIEW.width), top: share(y - halo - VIEW.y, VIEW.height), width: share(halo * 2, VIEW.width), height: share(halo * 2, VIEW.height), '--on': `${1500 + i * 35}ms` } as CSSProperties
  return (
    <span className="ignite absolute" style={place}>
      <span className="fairy-halo twinkle absolute inset-0" style={pace} />
      <span className="twinkle-core absolute rounded-[50%] bg-[#fff6df]" style={{ ...pace, inset: share(HALO - BULB, HALO * 2) }} />
    </span>
  )
}

/**
 * The ground they stand on, which ties them to the page around them: the string that draws them
 * runs on along the ground to either side, through the garland's own leaves and flowers, and
 * fades into the dusk; a low pool of its light lies under their feet. It is drawn in the couple's
 * units but outside their box, as far as the screen's edges on a phone (the hero clips it there).
 * Like the garland, it is still: only its bulbs breathe, each a box of its own.
 */
function Ground({ first }: { first: number }) {
  const id = useId().replace(/:/g, '')
  const { pool } = GROUND
  return (
    <span aria-hidden className="pointer-events-none absolute inset-0 block">
      <Glow
        light="warm"
        strength={0.3}
        style={{ left: share(pool.x - pool.rx - VIEW.x, VIEW.width), top: share(pool.y - pool.ry - VIEW.y, VIEW.height), width: share(pool.rx * 2, VIEW.width), height: share(pool.ry * 2, VIEW.height) }}
      />
      <svg viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.width} ${VIEW.height}`} className="absolute inset-0 block size-full overflow-visible" fill="none" strokeLinecap="round">
        <defs>
          {/* Each wire fades as it runs away from them (along x, in the drawing's units). */}
          {GROUND.trails.map(({ from, to }, k) => (
            <linearGradient key={from} id={`${id}-trail-${k}`} gradientUnits="userSpaceOnUse" x1={from} y1="0" x2={to} y2="0">
              <stop offset="0" stopColor={LIT} stopOpacity="0.5" />
              <stop offset="1" stopColor={LIT} stopOpacity="0" />
            </linearGradient>
          ))}
        </defs>
        {GROUND.trails.map(({ d }, k) => (
          <path key={d} d={d} stroke={`url(#${id}-trail-${k})`} strokeWidth="0.7" />
        ))}
        {GROUND.leaves.map(([x, y, turn, size, deep, light]) => (
          <path key={x} d={LEAF} fill={deep ? GREENS_ON_BLUE.deep : GREENS_ON_BLUE.light} opacity={light} className="sm:opacity-90" transform={`translate(${x} ${y}) rotate(${turn}) scale(${size})`} />
        ))}
        {/* The garland's little bunches of wildflowers, growing up from the string. */}
        {GROUND.bunches.map(([x, y, size]) => (
          <Bunch key={x} x={x} y={y} size={size} />
        ))}
      </svg>
      {GROUND.bulbs.map(([x, y, size], k) => (
        <Bulb key={x} x={x} y={y} i={first + k} size={size} />
      ))}
      {/* Wider than a phone: the ground goes on, mirrored to either side. */}
      <span className="hidden sm:block">
        <svg viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.width} ${VIEW.height}`} className="absolute inset-0 block size-full overflow-visible" fill="none" strokeLinecap="round">
          <defs>
            <linearGradient id={`${id}-far`} gradientUnits="userSpaceOnUse" x1="90" y1="0" x2={FAR.end} y2="0">
              <stop offset="0" stopColor={LIT} stopOpacity="0" />
              <stop offset="0.35" stopColor={LIT} stopOpacity="0.5" />
              <stop offset="0.76" stopColor={LIT} stopOpacity="0.5" />
              <stop offset="1" stopColor={LIT} stopOpacity="0" />
            </linearGradient>
          </defs>
          {[1, -1].map((side) => (
            <g key={side} transform={side < 0 ? 'translate(-28 0) scale(-1 1)' : undefined}>
              <path d={far.wire} stroke={`url(#${id}-far)`} strokeWidth="0.7" />
              {far.leaves.map((leaf) => (
                <path key={leaf.x} d={LEAF} fill={leaf.deep ? GREENS_ON_BLUE.deep : GREENS_ON_BLUE.light} opacity={leaf.light} transform={`translate(${leaf.x} ${leaf.y}) rotate(${leaf.turn}) scale(${leaf.size})`} />
              ))}
              {far.bunches.map((bunch) => (
                <Bunch key={bunch.x} {...bunch} />
              ))}
            </g>
          ))}
        </svg>
        {far.bulbs.flatMap(({ x, y, size }, k) => [
          <Bulb key={x} x={x} y={y} i={first + 10 + k} size={size} />,
          <Bulb key={-x} x={-28 - x} y={y} i={first + 21 + k} size={size} />,
        ])}
      </span>
    </span>
  )
}

/**
 * Danica and Miguel, drawn in fairy lights: each of them one thin glowing wire with the garland's
 * warm bulbs along it, standing tall side by side and hand in hand, their heads tilted together, with its
 * flowers in her hair, in her bouquet and on his lapel. The string runs on along the ground from their feet to either side, through the
 * garland's leaves and flowers (`Ground`), so they stand in the same garden as the lights above.
 * They are made of the same light as the string above them, and stand as still as it hangs: the
 * bulbs breathe, each at its own pace, and nothing else moves until a visitor taps them (or
 * presses Enter). Then they lean in, slowly and only a little, their heads touch with a spray of
 * warm sparks and a swell of light, and they stand back up. `onKiss` tells the page each time
 * their heads meet. `className` sizes and places them: give it a height, and the width follows (the ground runs
 * on outside that box, to either side).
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
      <Ground first={HER.bulbs.length + HIM.bulbs.length} />
      <Drawn figure={HIM} leaning={leaning} first={HER.bulbs.length} />
      <Drawn figure={HER} leaning={leaning} first={0} />
      <span aria-hidden className="pointer-events-none absolute" style={MEET}>
        {kisses > 0 && <Sparks key={kisses} count={11} reach={52} />}
      </span>
    </button>
  )
}
