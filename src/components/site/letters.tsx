/**
 * Text that arrives letter by letter out of a soft blur (`letter` in styles.css). Screen
 * readers get the words whole; the letters are for the eyes.
 */
export function Letters({ text, delay = 0, step = 70, className = '' }: { text: string; delay?: number; step?: number; className?: string }) {
  return (
    <span className={className}>
      <span className="sr-only">{text}</span>
      <span aria-hidden>
        {Array.from(text).map((ch, i) => (
          <span key={i} className="letter" style={{ '--d': `${delay + i * step}ms` } as React.CSSProperties}>
            {ch === ' ' ? ' ' : ch}
          </span>
        ))}
      </span>
    </span>
  )
}
