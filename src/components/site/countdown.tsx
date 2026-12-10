import NumberFlow, { NumberFlowGroup } from '@number-flow/react'
import { useEffect, useState } from 'react'

import { GlassCard } from '@/components/liquid-glass'

const UNITS = [
  { key: 'days', label: 'Days' },
  { key: 'hours', label: 'Hours' },
  { key: 'minutes', label: 'Min' },
  { key: 'seconds', label: 'Sec' },
] as const

type Left = Record<(typeof UNITS)[number]['key'], number>

function left(to: number, now: number): Left | null {
  const ms = to - now
  if (ms <= 0) return null
  return { days: Math.floor(ms / 864e5), hours: Math.floor(ms / 36e5) % 24, minutes: Math.floor(ms / 6e4) % 60, seconds: Math.floor(ms / 1e3) % 60 }
}

/**
 * Days, hours, minutes and seconds to the wedding, on a card of glass that bends the scene
 * behind it. The clock starts after mount (the page is prerendered: no time in the HTML).
 */
export function Countdown({ to, className = '' }: { to: string; className?: string }) {
  const target = Date.parse(to)
  const [now, setNow] = useState<number | null>(null)
  useEffect(() => {
    setNow(Date.now())
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [])
  const parts = now === null ? null : left(target, now)
  const done = now !== null && parts === null

  return (
    <GlassCard tint={0.78} blur={3} className={`rounded-[28px] px-4 py-3.5 ${className}`}>
      {done ? (
        <p className="py-2 text-center font-serif text-3xl text-french">Just married</p>
      ) : (
        <div role="timer" aria-label={parts ? `${parts.days} days to go` : 'Counting down'} className="grid grid-cols-4">
          <NumberFlowGroup>
            {UNITS.map(({ key, label }, i) => (
              <div key={key} className={`flex flex-col items-center ${i ? 'border-l border-french/15' : ''}`}>
                <span aria-hidden className="font-serif text-[2.1rem] leading-none text-ink tabular-nums">
                  {parts ? (
                    <NumberFlow
                      value={parts[key]}
                      trend={-1}
                      format={{ minimumIntegerDigits: key === 'days' ? 1 : 2 }}
                      digits={key === 'minutes' || key === 'seconds' ? { 1: { max: 5 } } : undefined}
                    />
                  ) : (
                    '–'
                  )}
                </span>
                <span aria-hidden className="mt-1 text-[10px] font-medium tracking-[0.18em] text-french-deep uppercase">
                  {label}
                </span>
              </div>
            ))}
          </NumberFlowGroup>
        </div>
      )}
    </GlassCard>
  )
}
