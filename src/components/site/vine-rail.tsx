import type { CSSProperties } from 'react'

// The leaf and the tendril of the home page's vine (home/journey-line.tsx): keep them alike.
const LEAF = 'M0 0C4-8 15-10 25-3C18 4 8 5 0 0Z'
const TENDRIL = 'M0 0C9-3 18-10 27-22C32-29 43-33 46-26C48-21 42-18 39-22'

/**
 * One stretch of a vine running down a list (the Details schedule): a leafy bud beside its item
 * and a stem swaying down to the next one. The home page's vine, drawn again: an olive stem, sage
 * leaves, an ivory bud. Goes in a `relative` list item whose list leaves 1.75rem on the left
 * (`pl-7`) and 2rem between items (`gap-8`), which the stem crosses. The `last` stretch ends in a
 * tendril. Stems grow one after another as the list opens (`sprout`, staggered by `index`).
 */
export function VineRail({ index, last = false }: { index: number; last?: boolean }) {
  const pace = { '--i': index, '--after': '250ms' } as CSSProperties
  return (
    <>
      {!last && (
        <svg aria-hidden focusable="false" viewBox="0 0 16 100" preserveAspectRatio="none" className="sprout pointer-events-none absolute top-2 -left-7 h-[calc(100%+2rem)] w-4 overflow-visible" style={pace}>
          <path d="M8 0C16 12 16 38 8 50S0 88 8 100" fill="none" stroke="var(--color-olive)" strokeOpacity="0.8" strokeWidth="1.55" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        </svg>
      )}
      <svg aria-hidden focusable="false" width="1" height="1" className="ignite pointer-events-none absolute top-2 -left-5 overflow-visible" style={{ '--on': `${index * 220 + 150}ms` } as CSSProperties}>
        <g transform="scale(.72)" stroke="var(--color-olive)" strokeWidth="1.2">
          {last && <path d={TENDRIL} transform="rotate(129) scale(.62)" fill="none" strokeWidth="1.9" strokeLinecap="round" />}
          <path d={LEAF} transform="rotate(-36)" fill="var(--color-sage)" fillOpacity="0.52" />
          <path d="M0 0Q9-2 20-2.5" transform="rotate(-36)" fill="none" opacity="0.59" />
          <path d={LEAF} transform="rotate(-146) scale(.83)" fill="var(--color-sage)" fillOpacity="0.46" />
          <circle r="3.4" fill="var(--color-ivory)" />
        </g>
      </svg>
    </>
  )
}
