import botanicalSpray from '@/assets/ornaments/botanical-spray.svg'

/** The invitation's wildflowers, used along the margins of the pages. */
export function WildflowerSprig({ width, className = '' }: { width: number; className?: string }) {
  const height = Math.round(width * (226 / 104))
  return (
    <img
      src={botanicalSpray}
      alt=""
      width={width}
      height={height}
      style={{ maxWidth: width, maxHeight: height }}
      className={`pointer-events-none absolute ${className}`}
    />
  )
}
