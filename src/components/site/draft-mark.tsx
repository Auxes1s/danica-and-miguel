import { GlassBadge } from '@/components/liquid-glass'
import { wedding } from '@/content/wedding'

/** "Draft", flowing through glass, on every page while wedding.draft is true: the facts are placeholders. */
export function DraftMark({ className = 'bg-french text-ivory' }: { className?: string }) {
  if (!wedding.draft) return null
  return (
    <span className="relative" title="Wireframe: dates, places and copy are placeholders">
      <GlassBadge className={className}>Draft</GlassBadge>
      <span className="sr-only">Draft: dates, places and details on this site are placeholders.</span>
    </span>
  )
}
