import { useEffect, useSyncExternalStore } from 'react'

// The tab bar steps aside while a guest is inside the RSVP form, as an app hides its tab bar
// in a task: one thing on the screen, and the form's own buttons where the thumb is.

let hidden = 0
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export const useDockHidden = () =>
  useSyncExternalStore(
    subscribe,
    () => hidden > 0,
    () => false,
  )

/** Hides the tab bar while the calling component is mounted and `when` is true. */
export function useHideDock(when = true) {
  useEffect(() => {
    if (!when) return
    hidden++
    emit()
    return () => {
      hidden--
      emit()
    }
  }, [when])
}
