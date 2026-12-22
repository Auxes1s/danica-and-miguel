import type { ReactNode } from 'react'

/** A home section's eyebrow and serif title, centred, rising in as it scrolls into view. */
export function Heading({ id, eyebrow, className = '', children }: { id: string; eyebrow: string; className?: string; children: ReactNode }) {
  return (
    <div className={`reveal text-center ${className}`}>
      <p className="text-eyebrow font-medium text-olive uppercase">{eyebrow}</p>
      <h2 id={id} className="mt-3 font-serif text-display text-french">
        {children}
      </h2>
    </div>
  )
}
