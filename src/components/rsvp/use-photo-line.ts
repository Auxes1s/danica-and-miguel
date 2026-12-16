import { useCallback, useEffect, useRef, useState } from 'react'

import { wedding } from '@/content/wedding'
import { CENTRE, PHOTO_LIMITS, PhotoError, closePhoto, framePhoto, hungPhotos, openPhoto, photosBackend, rememberHung, type Frame, type HungPhoto, type Picked, type PhotoUpload } from '@/lib/photos'

/** Bulbs on the line's string of lights: an even number, so none hides behind the peg at the middle. */
export const BULBS = 8
/** The pause between one bulb coming on and the next, so they always light left to right, however the upload's progress arrives. */
const BULB_STEP = 110

/**
 * Where the print is: `empty` (waiting for a photo), `picked` (a photo in it, being framed and
 * captioned), `hanging` (on its way up) or `hung` (on the line).
 */
export type LineView = 'empty' | 'picked' | 'hanging' | 'hung'

/**
 * The photo line's state for one invitation: the photos this device has hung, the one being got
 * ready, and the hanging itself. It lives above the print (`PhotoStage`) so that whoever owns
 * the step's one button, the RSVP's footer or the confirmation's own, can hang with it.
 *
 * Mounted only once an invitation is open, which only ever happens in the browser, so the
 * device's memory can be read at once.
 */
export function usePhotoLine(code: string) {
  const prompts = wedding.rsvp.photoPrompts
  const demo = photosBackend().kind === 'demo'
  const [hung, setHung] = useState<HungPhoto[]>(() => (typeof window === 'undefined' ? [] : hungPhotos(code)))
  /** A fresh print is up for another photo (always, while nothing is hung). */
  const [adding, setAdding] = useState(false)
  /** Which hung print is in view. */
  const [shown, setShown] = useState(() => Math.max(0, hung.length - 1))
  const [picked, setPicked] = useState<Picked | null>(null)
  const [opening, setOpening] = useState(false)
  const [frame, setFrame] = useState<Frame>(CENTRE)
  const [caption, setCaptionText] = useState('')
  const [share, setShare] = useState(false)
  const [promptId, setPromptId] = useState<string | null>(prompts[0]?.id ?? null)
  /** How much of the photo has gone up, 0 to 1, while it is hanging. */
  const [progress, setProgress] = useState<number | null>(null)
  const [error, setError] = useState('')
  /** Said aloud to screen readers as the photo goes up and lands. */
  const [said, setSaid] = useState('')
  /** Counts the photos hung in this visit: the print swings as each one lands. */
  const [landed, setLanded] = useState(0)

  const view: LineView = progress !== null ? 'hanging' : picked ? 'picked' : hung.length && !adding ? 'hung' : 'empty'
  const full = hung.length >= PHOTO_LIMITS.perInvitation

  // The lights follow the photo: dark while it waits, on along the line as it goes up, all aglow once it hangs.
  const goal = view === 'hung' ? BULBS : view === 'hanging' ? Math.min(BULBS - 1, Math.max(1, Math.round((progress ?? 0) * BULBS))) : 0
  const [lit, setLit] = useState(0)
  useEffect(() => {
    if (lit === goal) return
    if (goal < lit) return setLit(goal)
    const next = setTimeout(() => setLit((n) => Math.min(goal, n + 1)), BULB_STEP)
    return () => clearTimeout(next)
  }, [lit, goal])

  // Let go of the preview when the line goes away.
  const held = useRef<Picked | null>(null)
  useEffect(() => () => closePhoto(held.current), [])

  const choose = useCallback(async (file: File) => {
    setError('')
    setOpening(true)
    try {
      const next = await openPhoto(file)
      closePhoto(held.current)
      held.current = next
      setPicked(next)
      setFrame(CENTRE)
    } catch (e) {
      setError(e instanceof PhotoError ? e.message : 'We couldn’t read that photo. Try another one.')
    } finally {
      setOpening(false)
    }
  }, [])

  /** Takes the photo back off the print, before it is hung. */
  const clear = useCallback(() => {
    closePhoto(held.current)
    held.current = null
    setPicked(null)
    setError('')
  }, [])

  const setCaption = useCallback((text: string) => {
    // One line of handwriting: no line breaks, and never longer than the print's border holds.
    setCaptionText(text.replace(/\s*\n+\s*/g, ' ').slice(0, PHOTO_LIMITS.caption))
  }, [])

  const busy = useRef(false)
  /** Hangs the picked photo. Resolves true once it is on the line; false leaves it picked, with `error` saying why. */
  const hang = useCallback(async () => {
    const photo = held.current
    if (!photo || busy.current) return false
    busy.current = true
    setError('')
    setProgress(0)
    setSaid('Hanging your photo on our line.')
    try {
      const words = caption.trim().replace(/\s+/g, ' ')
      const framed = photo.kind === 'ready' ? await framePhoto(photo, frame) : null
      const upload: PhotoUpload =
        photo.kind === 'ready'
          ? { photo: photo.full, ext: 'jpg', thumb: framed?.blob ?? null, caption: words, prompt: promptId, share }
          : { photo: photo.file, ext: photo.ext, thumb: null, caption: words, prompt: promptId, share }
      const { id, at } = await photosBackend().hang(code, upload, (done) => setProgress((was) => Math.max(was ?? 0, done)))
      const print: HungPhoto = { id, caption: words, share, at, thumb: framed?.dataUrl ?? '' }
      rememberHung(code, print)
      const list = [...hung, print].slice(-PHOTO_LIMITS.perInvitation)
      setHung(list)
      setShown(list.length - 1)
      setAdding(false)
      closePhoto(photo)
      held.current = null
      setPicked(null)
      setCaptionText('')
      setShare(false)
      setLanded((n) => n + 1)
      setSaid('Your photo is on our line.')
      return true
    } catch (e) {
      setSaid('')
      setError(e instanceof PhotoError ? e.message : 'Your photo didn’t go up. Please try again.')
      return false
    } finally {
      busy.current = false
      setProgress(null)
    }
  }, [caption, code, frame, hung, promptId, share])

  /** A fresh, empty print for one more photo. */
  const another = useCallback(() => {
    setSaid('')
    setError('')
    setAdding(true)
  }, [])
  /** Never mind the fresh print: back to the ones on the line. */
  const settle = useCallback(() => {
    clear()
    setAdding(false)
  }, [clear])

  return {
    view,
    demo,
    hung,
    shown: Math.min(shown, Math.max(0, hung.length - 1)),
    setShown,
    full,
    picked,
    opening,
    frame,
    setFrame,
    caption,
    setCaption,
    share,
    setShare,
    prompts,
    prompt: prompts.find((p) => p.id === promptId) ?? prompts[0],
    setPromptId,
    lit,
    error,
    said,
    landed,
    choose,
    clear,
    hang,
    another,
    settle,
  }
}

export type PhotoLine = ReturnType<typeof usePhotoLine>
