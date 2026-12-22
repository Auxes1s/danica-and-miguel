import { Link } from '@tanstack/react-router'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'

import { EmptyPicture, Peg, Print, TwineCord, TwinePin } from '@/components/site/twine'
import { wedding } from '@/content/wedding'
import { hungPhotos, photosBackend, type HungPhoto, type WallPhoto } from '@/lib/photos'
import { rememberedCode } from '@/lib/rsvp'

import { Heading } from './heading'

/**
 * PLACEHOLDERS: soft colours standing in for the engagement photos, in the theme's lights (warm
 * light, greenery, sky, French Blue). Put each photo in public/ and an <img> in place of its colour.
 */
const STANDINS = [
  'radial-gradient(120% 90% at 28% 18%, #fff4d6 0%, #ffcf7f 20%, #a9cdee 60%, #0072bb 100%)',
  'linear-gradient(165deg, #eef1e6 0%, #b9c9a6 48%, #7f9663 100%)',
  'radial-gradient(110% 85% at 70% 22%, #fbf8f1 0%, #a9cdee 48%, #0b4f86 100%)',
  'radial-gradient(95% 75% at 45% 32%, #fff6df 0%, #ffcf7f 34%, #c9a87c 74%, #8a6d4a 100%)',
  'linear-gradient(200deg, #a9cdee 0%, #0072bb 55%, #0b4f86 100%)',
]
// Slight differences in resting angle and stiffness keep the frames from swinging in unison.
const TILT = [-3, 2.4, -1.8, 3, -2.2]
const STIFFNESS = [92, 106, 86, 102, 96]
const REDUCED_MOTION = '(prefers-reduced-motion: reduce)'

const photos = wedding.photos
// Each horizontal SVG unit is 1% of the carousel's width. `step` is from one print to the next;
// `lead` is from the end of the line to the first. On a phone a print stands in the middle at a
// time; a tablet shows three, and a desktop all five of the couple's at once.
const HANGS = {
  phone: { step: 62, lead: 50 },
  tablet: { step: 31, lead: 19 },
  desktop: { step: 19, lead: 12 },
}
type Hang = (typeof HANGS)[keyof typeof HANGS]
const ANCHOR_INSET = 7
const ANCHOR_Y = 14
const SAG = 34
/** Past this many prints a dot each no longer fits a phone's width: the strip shows a count and two arrows instead. */
const MAX_DOTS = 7

/** The twine for `count` prints: its length, its path, and how far down it is at each peg. */
function twine(count: number, { step, lead }: Hang) {
  const width = Math.max(100, 2 * lead + Math.max(0, count - 1) * step)
  const d = `M ${ANCHOR_INSET} ${ANCHOR_Y} Q ${width / 2} ${ANCHOR_Y + 2 * SAG} ${width - ANCHOR_INSET} ${ANCHOR_Y}`
  const pegY = (index: number) => {
    const offset = (lead + index * step - width / 2) / (width / 2 - ANCHOR_INSET)
    return ANCHOR_Y + SAG * (1 - offset ** 2)
  }
  return { width, d, pegY }
}

/**
 * Photo prints pegged along a length of twine. On a phone that remembers an RSVP code, one more
 * print hangs after them: the photo that guest hung on the line with their reply, or an empty
 * print, "This one's yours", leading to the RSVP's photo line. After it comes the guest line: the
 * guests' photos Danica & Miguel chose to show here (`photosBackend().wall()`), if there are any.
 */
export function PhotoStrip() {
  const section = useRef<HTMLElement>(null)
  const scroller = useRef<HTMLDivElement>(null)
  const jumpFrame = useRef(0)
  const [activePhoto, setActivePhoto] = useState(0)
  // Read from this device after mount: the prerendered page has the engagement photos only.
  const [yours, setYours] = useState<{ photo: HungPhoto | null } | null>(null)
  useEffect(() => {
    const code = rememberedCode()
    if (code) setYours({ photo: hungPhotos(code)[0] ?? null })
  }, [])

  // The guest line is fetched once, as the strip comes near the screen: a visit that never
  // scrolls this far asks the couple's storage for nothing.
  const [wall, setWall] = useState<WallPhoto[]>([])
  useEffect(() => {
    const el = section.current
    if (!el) return
    let gone = false
    let held: WallPhoto[] = []
    const near = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        near.disconnect()
        photosBackend()
          .wall()
          .then((prints) => {
            if (gone) return prints.forEach((p) => URL.revokeObjectURL(p.src))
            held = prints
            setWall(prints)
          })
          // No guest line this visit: the engagement photos hang as they always do.
          .catch(() => {})
      },
      { rootMargin: '600px 0px' },
    )
    near.observe(el)
    return () => {
      gone = true
      near.disconnect()
      held.forEach((p) => URL.revokeObjectURL(p.src))
    }
  }, [])
  // This guest's own print already hangs as "yours": not twice.
  const guests = wall.filter((p) => p.id !== yours?.photo?.id)
  const firstGuest = photos.length + (yours ? 1 : 0)

  const count = firstGuest + guests.length
  const lastPhoto = Math.max(0, count - 1)
  const [hang, setHang] = useState<Hang>(HANGS.phone)
  useLayoutEffect(() => {
    const tablet = window.matchMedia('(min-width: 48rem)')
    const desktop = window.matchMedia('(min-width: 64rem)')
    const pick = () => setHang(desktop.matches ? HANGS.desktop : tablet.matches ? HANGS.tablet : HANGS.phone)
    pick()
    tablet.addEventListener('change', pick)
    desktop.addEventListener('change', pick)
    return () => {
      tablet.removeEventListener('change', pick)
      desktop.removeEventListener('change', pick)
    }
  }, [])
  const line = twine(count, hang)
  // Every print is in view at once: nothing to scroll, so no dots or arrows either.
  const scrolls = lastPhoto > 0 && line.width > 100

  useEffect(() => {
    const el = scroller.current
    if (!el || lastPhoto === 0) return

    const reducedMotion = window.matchMedia(REDUCED_MOTION)
    const frames = Array.from(el.querySelectorAll<HTMLElement>('.photo-strip-frame'), (element, i) => ({
      element,
      index: i,
      stiffness: STIFFNESS[i % STIFFNESS.length],
      angle: 0,
      velocity: 0,
    }))

    let visible = false
    let width = el.clientWidth
    let range = el.scrollWidth - width
    const scrollOffset = () => Math.min(range, Math.max(0, el.scrollLeft))
    let offset = scrollOffset()
    let lastOffset = offset
    let active = 0
    let lastTime = 0
    let scrollSpeed = 0
    let frameId = 0

    const stopSway = () => {
      cancelAnimationFrame(frameId)
      frameId = 0
      lastTime = 0
      lastOffset = offset
      scrollSpeed = 0
      for (const frame of frames) {
        frame.angle = 0
        frame.velocity = 0
        frame.element.style.removeProperty('--photo-sway')
      }
    }

    const sway = (time: number) => {
      const elapsed = lastTime ? Math.max(0.001, (time - lastTime) / 1000) : 1 / 60
      const dt = Math.min(elapsed, 1 / 30)
      lastTime = time

      const pixelsPerSecond = (offset - lastOffset) / elapsed
      lastOffset = offset
      // Soften quick flings and uneven scroll updates before using them to tug on the pegs.
      const speed = 840 * Math.tanh(pixelsPerSecond / 500)
      const speedChange = (speed - scrollSpeed) * (1 - Math.exp(-22 * dt))
      scrollSpeed += speedChange
      const lean = -scrollSpeed * 0.014
      const kick = -speedChange * 0.065

      let moving = Math.abs(scrollSpeed) > 2
      for (const frame of frames) {
        // Damping lets the frame swing past its resting angle and settle.
        const pull = (lean - frame.angle) * frame.stiffness
        frame.velocity += kick + (pull - 8.5 * frame.velocity) * dt
        frame.angle += frame.velocity * dt
        // Let the whole string swing, but only paint prints within a viewport of centre.
        if (Math.abs(frame.index * range / lastPhoto - offset) <= width) {
          frame.element.style.setProperty('--photo-sway', `${frame.angle.toFixed(2)}deg`)
        }
        moving ||= Math.abs(frame.angle) > 0.1 || Math.abs(frame.velocity) > 0.6
      }

      if (moving) frameId = requestAnimationFrame(sway)
      else stopSway()
    }

    // Read scrollLeft once per scroll, never during the spring's settling frames.
    const syncOffset = () => {
      offset = scrollOffset()
      const next = range > 0 ? Math.round(offset / range * lastPhoto) : 0
      if (active !== next) {
        active = next
        setActivePhoto(next)
      }
    }
    const onScroll = () => {
      syncOffset()
      if (!visible || reducedMotion.matches || document.hidden) lastOffset = offset
      else if (!frameId) frameId = requestAnimationFrame(sway)
    }

    syncOffset()
    const visibility = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      if (!visible) stopSway()
    })
    visibility.observe(el)
    const resize = new ResizeObserver(() => {
      width = el.clientWidth
      range = el.scrollWidth - width
      syncOffset()
      stopSway()
    })
    resize.observe(el)
    el.addEventListener('scroll', onScroll, { passive: true })
    document.addEventListener('visibilitychange', stopSway)
    reducedMotion.addEventListener('change', stopSway)
    return () => {
      resize.disconnect()
      visibility.disconnect()
      el.removeEventListener('scroll', onScroll)
      document.removeEventListener('visibilitychange', stopSway)
      reducedMotion.removeEventListener('change', stopSway)
      cancelAnimationFrame(jumpFrame.current)
      stopSway()
    }
  }, [lastPhoto, hang])

  function goToPhoto(index: number) {
    const el = scroller.current
    if (!el || lastPhoto === 0) return

    cancelAnimationFrame(jumpFrame.current)
    const left = (el.scrollWidth - el.clientWidth) * (index / lastPhoto)
    if (!window.matchMedia(REDUCED_MOTION).matches) {
      el.scrollTo({ left, behavior: 'smooth' })
      return
    }

    el.scrollTo({ left, behavior: 'instant' })
    // A cancelled smooth scroll can apply one last offset on the following frame.
    jumpFrame.current = requestAnimationFrame(() => {
      if (Math.abs(el.scrollLeft - left) > 1) el.scrollTo({ left, behavior: 'instant' })
    })
  }

  if (!photos.length) return null

  return (
    <section ref={section} aria-labelledby="photos" className="mt-20 md:mt-28">
      <div className="px-6">
        <Heading id="photos" eyebrow="Engagement photos">
          A few <em className="text-ink">favourites</em>
        </Heading>
      </div>
      <div
        className="photo-strip reveal panel relative isolate mt-8 overflow-clip rounded-t-[50%_3.75rem] rounded-b-[2rem] bg-linear-to-b from-mist/75 via-ivory to-linen pt-7 pb-3 ring-1 ring-gold/30 ring-inset"
        style={{ '--photo-step': `${hang.step}cqw`, '--photo-lead': `${hang.lead}cqw` } as CSSProperties}
      >
        <div
          ref={scroller}
          id="engagement-photo-strip"
          role="region"
          aria-label="Engagement photos"
          tabIndex={scrolls ? 0 : undefined}
          className="photo-strip-scroller snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] focus-visible:-outline-offset-2 motion-safe:scroll-smooth [&::-webkit-scrollbar]:hidden"
        >
          <div className="relative w-max overflow-clip">
            <svg
              aria-hidden
              width="100%"
              height={ANCHOR_Y + SAG}
              viewBox={`0 0 ${line.width} ${ANCHOR_Y + SAG}`}
              preserveAspectRatio="none"
              className="pointer-events-none absolute top-0 left-0 overflow-visible"
            >
              <TwineCord d={line.d} />
            </svg>
            {[ANCHOR_INSET, line.width - ANCHOR_INSET].map((x) => (
              <TwinePin key={x} left={`${x}cqw`} top={ANCHOR_Y} />
            ))}
            <ul role="list" className="photo-strip-frames flex items-start pb-8">
              {photos.map((photo, i) => (
                <li
                  key={photo.id}
                  className="photo-strip-slide shrink-0 snap-center"
                  style={{ paddingTop: line.pegY(i) }}
                >
                  <div className="photo-strip-frame relative pt-3" style={{ '--photo-tilt': `${TILT[i % TILT.length]}deg` } as CSSProperties}>
                    <Peg />
                    <Print caption={photo.caption}>
                      <div aria-hidden className="aspect-[4/5]" style={{ background: STANDINS[i % STANDINS.length] }} />
                    </Print>
                  </div>
                </li>
              ))}
              {yours && (
                <li className="photo-strip-slide shrink-0 snap-center" style={{ paddingTop: line.pegY(photos.length) }}>
                  <div className="photo-strip-frame relative pt-3" style={{ '--photo-tilt': `${TILT[photos.length % TILT.length]}deg` } as CSSProperties}>
                    <Peg />
                    <Link
                      to="/rsvp"
                      hash="send-photos"
                      viewTransition
                      aria-label={yours.photo ? 'Your photo, on our line. Open your reply to hang another' : 'This one’s yours: hang a photo of you with us'}
                      className="enter block rounded-xs focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-french"
                    >
                      {yours.photo ? (
                        <Print caption={yours.photo.caption || 'Yours, on our line'} captionClassName={yours.photo.caption ? 'text-xl text-ink' : 'text-xl text-french-deep'}>
                          {yours.photo.thumb ? (
                            <img src={yours.photo.thumb} alt="" draggable={false} className="block aspect-[4/5] w-full object-cover" />
                          ) : (
                            <div aria-hidden className="grid aspect-[4/5] place-items-center bg-linear-to-b from-mist/60 to-linen font-serif text-3xl text-french-deep">
                              ♥
                            </div>
                          )}
                        </Print>
                      ) : (
                        <Print caption="This one’s yours" captionClassName="text-xl text-french-deep">
                          <EmptyPicture>
                            <span aria-hidden className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 text-center">
                              <span className="grid size-11 place-items-center rounded-full bg-ivory font-serif text-3xl leading-none text-french shadow-[0_4px_12px_-6px_rgb(22_50_79/0.4)]">+</span>
                              <span className="text-xs font-medium tracking-[0.14em] text-ink-soft uppercase">Add your photo</span>
                            </span>
                          </EmptyPicture>
                        </Print>
                      )}
                    </Link>
                  </div>
                </li>
              )}
              {guests.map((guest, i) => (
                <li key={guest.id} className="photo-strip-slide shrink-0 snap-center" style={{ paddingTop: line.pegY(firstGuest + i) }}>
                  <div className="photo-strip-frame relative pt-3" style={{ '--photo-tilt': `${TILT[(firstGuest + i) % TILT.length]}deg` } as CSSProperties}>
                    <Peg />
                    {/* The caption is the guest's own words: shown as text, never as markup. */}
                    <Print caption={guest.caption || <span aria-hidden>&nbsp;</span>} captionClassName="text-xl text-ink" className="enter">
                      <img src={guest.src} alt={guest.caption ? `A guest’s photo: ${guest.caption}` : 'A guest’s photo'} draggable={false} className="block aspect-[4/5] w-full object-cover" />
                    </Print>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
        {scrolls && count > MAX_DOTS && (
          <div role="group" aria-label="Choose a photo" className="flex items-center justify-center gap-1">
            <button
              type="button"
              aria-label="Previous photo"
              aria-controls="engagement-photo-strip"
              disabled={activePhoto === 0}
              onClick={() => goToPhoto(activePhoto - 1)}
              className="grid size-11 cursor-pointer place-items-center rounded-full font-serif text-2xl leading-none text-french-deep disabled:cursor-default disabled:opacity-35"
            >
              <span aria-hidden>‹</span>
            </button>
            <p className="min-w-16 text-center text-sm text-ink-soft tabular-nums">
              {activePhoto + 1} of {count}
            </p>
            <button
              type="button"
              aria-label="Next photo"
              aria-controls="engagement-photo-strip"
              disabled={activePhoto === lastPhoto}
              onClick={() => goToPhoto(activePhoto + 1)}
              className="grid size-11 cursor-pointer place-items-center rounded-full font-serif text-2xl leading-none text-french-deep disabled:cursor-default disabled:opacity-35"
            >
              <span aria-hidden>›</span>
            </button>
          </div>
        )}
        {scrolls && count <= MAX_DOTS && (
          <div role="group" aria-label="Choose a photo" className="flex justify-center">
            {Array.from({ length: count }, (_, i) => (
              <button
                key={photos[i]?.id ?? (yours && i === photos.length ? 'yours' : guests[i - firstGuest]?.id)}
                type="button"
                aria-label={`Show photo ${i + 1} of ${count}`}
                aria-controls="engagement-photo-strip"
                aria-current={i === activePhoto ? 'true' : undefined}
                onClick={() => goToPhoto(i)}
                className="group grid size-11 cursor-pointer place-items-center rounded-full"
              >
                <span aria-hidden className="size-1.5 rounded-full bg-olive/80 group-aria-current:scale-x-[2.5] group-aria-current:bg-french-deep motion-safe:transition-transform" />
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
