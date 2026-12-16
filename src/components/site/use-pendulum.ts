import { useCallback, useEffect, useRef } from 'react'

/** How hard the peg pulls a print back to rest, and how fast its swing dies away (it swings past rest a few times first). */
const STIFFNESS = 54
const DAMPING = 4.4
/** Quieter than this (degrees, degrees a second), the print is at rest and the loop stops. */
const STILL = { angle: 0.04, velocity: 0.4 }
const REDUCED_MOTION = '(prefers-reduced-motion: reduce)'

/**
 * A print hanging from its peg, as a damped pendulum: put `ref` on the frame (class `pegged`,
 * pivot at its top centre) and the swing is written to its `--photo-sway`, the variable the home
 * page's photo strip sways by. `kick` gives it a push (degrees a second: a tap, a photo landing);
 * `lean` holds it off to one side (degrees: a drag pulling on it) until it is leant back to 0.
 * At rest nothing runs; now and then a breath of air stirs it, while it is on screen. Under
 * reduced motion it never moves.
 */
export function usePendulum<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const body = useRef({ angle: 0, velocity: 0, lean: 0, frame: 0, last: 0 })

  const step = useCallback((time: number) => {
    const b = body.current
    const el = ref.current
    if (!el) {
      b.frame = 0
      return
    }
    // A background tab's long gap would fling it: never integrate more than a thirtieth of a second.
    const dt = b.last ? Math.min((time - b.last) / 1000, 1 / 30) : 1 / 60
    b.last = time
    b.velocity += ((b.lean - b.angle) * STIFFNESS - b.velocity * DAMPING) * dt
    b.angle += b.velocity * dt
    if (Math.abs(b.angle - b.lean) < STILL.angle && Math.abs(b.velocity) < STILL.velocity) {
      b.angle = b.lean
      b.velocity = 0
      b.frame = 0
      b.last = 0
      if (b.lean) el.style.setProperty('--photo-sway', `${b.lean.toFixed(2)}deg`)
      else el.style.removeProperty('--photo-sway')
      return
    }
    el.style.setProperty('--photo-sway', `${b.angle.toFixed(2)}deg`)
    b.frame = requestAnimationFrame(step)
  }, [])

  const wake = useCallback(() => {
    const b = body.current
    if (b.frame) return
    if (window.matchMedia(REDUCED_MOTION).matches) {
      // Nothing moves, and no push is saved up for later.
      b.velocity = 0
      b.lean = 0
      return
    }
    b.frame = requestAnimationFrame(step)
  }, [step])

  const kick = useCallback(
    (velocity: number) => {
      body.current.velocity += velocity
      wake()
    },
    [wake],
  )

  const lean = useCallback(
    (angle: number) => {
      body.current.lean = Math.max(-9, Math.min(9, angle))
      wake()
    },
    [wake],
  )

  useEffect(() => {
    const el = ref.current
    const b = body.current
    if (!el) return
    let seen = false
    const visibility = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting
    })
    visibility.observe(el)
    // A breath of air: a nudge too small to notice as anything but life, when nothing else moves it.
    let side = 1
    const breeze = setInterval(() => {
      if (!seen || document.hidden || b.frame || b.lean) return
      side = -side
      kick(side * 2.4)
    }, 5200)
    return () => {
      visibility.disconnect()
      clearInterval(breeze)
      cancelAnimationFrame(b.frame)
      b.frame = 0
      b.last = 0
    }
  }, [kick])

  return { ref, kick, lean }
}
