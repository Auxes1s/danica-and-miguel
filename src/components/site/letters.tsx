/**
 * Text that arrives letter by letter out of a soft blur (`letter` in styles.css). Screen
 * readers get the words whole; the letters are for the eyes. Each word is kept in one piece, so a
 * narrow screen breaks the line between words and never inside one.
 */
export function Letters({ text, delay = 0, step = 70, className = '' }: { text: string; delay?: number; step?: number; className?: string }) {
  let i = 0
  return (
    <span className={className}>
      <span className="sr-only">{text}</span>
      <span aria-hidden>
        {text.split(/( )/).map((word, w) => {
          const from = i
          i += Array.from(word).length
          if (word === ' ') return ' '
          return (
            <span key={w} className="inline-block whitespace-nowrap">
              {Array.from(word).map((ch, n) => (
                <span key={n} className="letter" style={{ '--d': `${delay + (from + n) * step}ms` } as React.CSSProperties}>
                  {ch}
                </span>
              ))}
            </span>
          )
        })}
      </span>
    </span>
  )
}
