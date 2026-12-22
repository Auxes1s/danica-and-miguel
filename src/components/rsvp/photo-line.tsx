import { ArrowDown02Icon, ArrowLeft02Icon, ArrowRight02Icon, ArrowUp02Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react'

import { GlassButton, GlassTabs } from '@/components/liquid-glass'
import { Switch } from '@/components/liquid-glass/controls/Switch'
import { FairyLights } from '@/components/site/fairy-lights'
import { EmptyPicture, Peg, Print, TwineCord, TwinePin } from '@/components/site/twine'
import { usePendulum } from '@/components/site/use-pendulum'
import { wedding } from '@/content/wedding'
import { PHOTO_LIMITS, coverFit, type HungPhoto } from '@/lib/photos'
import { PALETTE } from '@/lib/palette'

import { BULBS, usePhotoLine, type PhotoLine } from './use-photo-line'

// The line across the top of the stage, in FairyLights' own box (400 × 100, ends 10 down), so the
// twine and the string of lights hang as one. The print is pegged at its middle, its lowest point.
const TOP = 10
const SAG = 0.5
const CONTROL_Y = TOP + SAG * (100 - TOP) * 2
const TWINE = `M0 ${TOP} Q200 ${CONTROL_Y} 400 ${TOP}`
const PEG_Y = (TOP + CONTROL_Y) / 2
/** The print's resting tilt on its peg. */
const TILT = '-2deg'
/** One press of an arrow key moves the photo this far across its window (0 to 1). */
const NUDGE = 0.08
const ARROWS = { left: ArrowLeft02Icon, right: ArrowRight02Icon, up: ArrowUp02Icon, down: ArrowDown02Icon }

const clamp = (n: number) => Math.min(1, Math.max(0, n))
const quiet = 'cursor-pointer rounded-md min-h-11 px-1 text-sm font-medium text-french-deep underline underline-offset-4 disabled:opacity-50'

/** The tabs that swap which photo the couple asks for (`wedding.rsvp.photoPrompts`). Nothing once the choice no longer matters. */
export function PhotoPromptTabs({ line, className = '' }: { line: PhotoLine; className?: string }) {
  if (line.prompts.length < 2 || line.view === 'hung') return null
  return (
    <GlassTabs
      aria-label="Which photo"
      size="sm"
      value={line.prompt?.id ?? null}
      onValueChange={line.setPromptId}
      options={line.prompts.map((p) => ({ value: p.id, label: p.tab }))}
      highlightClassName="bg-white"
      className={`tap-tabs ${className}`}
    />
  )
}

/**
 * The photo line's stage: a length of the home page's twine with a string of fairy lights, unlit,
 * and one print on a peg. The guest taps the print to choose a photo, drags it to frame it,
 * writes its caption on the border, and hangs it: the lights come on along the line as it goes
 * up, and the print swings once as it lands. The print hangs as a real pendulum (`usePendulum`).
 *
 * The stage has no button of its own for hanging: whoever shows it calls `line.hang()` (the
 * RSVP's footer button, the confirmation's own).
 */
export function PhotoStage({ line }: { line: PhotoLine }) {
  const { view, picked, frame } = line
  const id = useId()
  const input = useRef<HTMLInputElement>(null)
  const pendulum = usePendulum<HTMLDivElement>()
  const { kick, lean } = pendulum
  const [framed, setFramed] = useState(false)
  const drag = useRef<{ pointer: number; x: number; y: number; time: number; speed: number } | null>(null)

  const fit = picked?.kind === 'ready' ? coverFit(picked.width, picked.height) : null
  const slides = fit ? (fit.travelX ? 'x' : fit.travelY ? 'y' : null) : null
  const print: HungPhoto | undefined = line.hung[line.shown]

  // A photo landing in the print gives it a little push; one hung on the line sets it swinging.
  const url = picked?.kind === 'ready' ? picked.url : picked ? 'raw' : ''
  useEffect(() => {
    if (!url) return
    setFramed(false)
    kick(-26)
  }, [url, kick])
  useEffect(() => {
    if (line.landed) kick(64)
  }, [line.landed, kick])

  const pick = () => {
    kick(34)
    input.current?.click()
  }

  const onDown = (event: PointerEvent<HTMLDivElement>) => {
    if (!slides || view !== 'picked') return
    event.currentTarget.setPointerCapture(event.pointerId)
    drag.current = { pointer: event.pointerId, x: event.clientX, y: event.clientY, time: event.timeStamp, speed: 0 }
  }
  const onMove = (event: PointerEvent<HTMLDivElement>) => {
    const d = drag.current
    if (!d || d.pointer !== event.pointerId || !fit) return
    const dx = event.clientX - d.x
    const dy = event.clientY - d.y
    const dt = Math.max(1, event.timeStamp - d.time)
    d.x = event.clientX
    d.y = event.clientY
    d.time = event.timeStamp
    // The photo is larger than its window by `…Pct`: a drag slides it by the part that is hidden.
    const el = event.currentTarget
    const roomX = el.offsetWidth * (1 - fit.widthPct / 100)
    const roomY = el.offsetHeight * (1 - fit.heightPct / 100)
    line.setFrame((f) => ({ x: roomX ? clamp(f.x + dx / roomX) : f.x, y: roomY ? clamp(f.y + dy / roomY) : f.y }))
    if (Math.abs(dx) + Math.abs(dy) > 2) setFramed(true)
    // The hand pulls the print along with it: it leans the way it is dragged, by how fast.
    d.speed += ((dx / dt) * 1000 - d.speed) * 0.3
    lean(d.speed * 0.006)
  }
  const onUp = (event: PointerEvent<HTMLDivElement>) => {
    if (drag.current?.pointer !== event.pointerId) return
    drag.current = null
    lean(0)
  }
  const onKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!slides || view !== 'picked') return
    const step = { ArrowLeft: [NUDGE, 0], ArrowRight: [-NUDGE, 0], ArrowUp: [0, NUDGE], ArrowDown: [0, -NUDGE] }[event.key]
    if (!step || (slides === 'x' ? !step[0] : !step[1])) return
    event.preventDefault()
    setFramed(true)
    line.setFrame((f) => ({ x: clamp(f.x + (slides === 'x' ? step[0] : 0)), y: clamp(f.y + (slides === 'y' ? step[1] : 0)) }))
  }

  /** One step along the way the photo slides, for the buttons under the print (no drag needed). */
  const nudge = (by: number) => {
    setFramed(true)
    line.setFrame((f) => ({ x: clamp(f.x + (slides === 'x' ? by : 0)), y: clamp(f.y + (slides === 'y' ? by : 0)) }))
  }

  const captionId = `${id}caption`
  const caption =
    view === 'hung' ? (
      print?.caption || <span aria-hidden>&nbsp;</span>
    ) : view === 'empty' ? (
      'This one’s yours'
    ) : (
      <span className="print-caption text-xl leading-tight text-ink" data-copy={line.caption || line.prompt?.caption || ' '}>
        <label htmlFor={captionId} className="sr-only">
          A caption for your photo (optional)
        </label>
        <textarea
          id={captionId}
          rows={1}
          maxLength={PHOTO_LIMITS.caption}
          enterKeyHint="done"
          autoCapitalize="sentences"
          readOnly={view === 'hanging'}
          value={line.caption}
          onChange={(e) => line.setCaption(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== 'Enter' || e.nativeEvent.isComposing) return
            e.preventDefault()
            e.currentTarget.blur()
          }}
          placeholder={line.prompt?.caption ?? 'Write a caption'}
          className="w-full min-w-0 resize-none overflow-hidden rounded-none border-b border-dashed border-gold/60 bg-transparent italic text-ink outline-none placeholder:text-ink-soft focus:border-french"
        />
      </span>
    )

  return (
    <div className="relative">
      <input
        ref={input}
        type="file"
        accept="image/*"
        tabIndex={-1}
        aria-hidden
        className="sr-only"
        onChange={(e) => {
          const file = e.target.files?.[0]
          // Cleared, so choosing the same photo again still counts as a choice.
          e.target.value = ''
          if (file) void line.choose(file)
        }}
      />
      <p role="status" className="sr-only">
        {line.said}
      </p>

      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-20">
        {/* The warmth of the lights on the linen behind the print, coming up with them. */}
        <div
          className="absolute -inset-x-5 -top-3 h-80 transition-opacity duration-[1400ms] ease-(--ease-soft)"
          style={{ opacity: line.lit / BULBS, background: 'radial-gradient(78% 60% at 50% 30%, rgb(255 207 127 / 0.62) 0%, rgb(255 236 196 / 0.42) 48%, transparent 100%)' }}
        />
        <FairyLights className="inset-0 h-full w-full" count={BULBS} sag={SAG} lit={line.lit} wire="var(--color-gold)" />
        <svg viewBox="0 0 400 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible">
          <TwineCord d={TWINE} />
        </svg>
        <TwinePin left="0%" top={`${TOP}%`} />
        <TwinePin left="100%" top={`${TOP}%`} />
      </div>

      <div className="relative mx-auto w-[min(12rem,100%)]" style={{ paddingTop: `calc(5rem * ${PEG_Y / 100})` }}>
        <div ref={pendulum.ref} className="pegged relative pt-3" style={{ '--photo-tilt': TILT } as CSSProperties}>
          <Peg />
          <Print caption={caption} captionClassName={view === 'empty' ? 'text-xl text-french-deep' : 'text-xl text-ink'}>
            {view === 'empty' && (
              <EmptyPicture>
                <button
                  type="button"
                  disabled={line.opening}
                  onClick={pick}
                  className="absolute inset-0 flex cursor-pointer flex-col items-center justify-center gap-2 px-3 text-center focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-french"
                >
                  <span aria-hidden className="grid size-11 place-items-center rounded-full bg-ivory font-serif text-3xl leading-none text-french shadow-[0_4px_12px_-6px_rgb(22_50_79/0.4)]">
                    +
                  </span>
                  <span className="text-sm font-medium text-ink">{line.opening ? 'Opening your photo…' : 'Tap to choose a photo'}</span>
                </button>
              </EmptyPicture>
            )}

            {(view === 'picked' || view === 'hanging') && picked?.kind === 'ready' && fit && (
              <div
                role="group"
                tabIndex={slides && view === 'picked' ? 0 : undefined}
                aria-label={slides ? `Your photo. Drag it, or use the ${slides === 'x' ? 'left and right' : 'up and down'} arrow keys, to frame it.` : 'Your photo'}
                className={`relative aspect-[4/5] overflow-hidden bg-linen outline-offset-2 focus-visible:outline-2 focus-visible:outline-french ${slides && view === 'picked' ? 'cursor-grab active:cursor-grabbing' : ''}`}
                style={{ touchAction: slides === 'x' ? 'pan-y' : slides === 'y' ? 'pan-x' : undefined }}
                onPointerDown={onDown}
                onPointerMove={onMove}
                onPointerUp={onUp}
                onPointerCancel={onUp}
                onKeyDown={onKey}
              >
                <img
                  key={picked.url}
                  src={picked.url}
                  alt=""
                  draggable={false}
                  className="develop pointer-events-none absolute top-0 left-0 max-w-none select-none"
                  style={{ width: `${fit.widthPct}%`, height: `${fit.heightPct}%`, transform: `translate(${fit.travelX * frame.x * 100}%, ${fit.travelY * frame.y * 100}%)` }}
                />
                {slides && view === 'picked' && (
                  <span
                    aria-hidden
                    className={`pointer-events-none absolute inset-x-0 bottom-2 mx-auto w-fit rounded-full bg-ink/55 px-2.5 py-1 text-xs font-medium text-ivory transition-opacity duration-500 ${framed ? 'opacity-0' : 'opacity-100'}`}
                  >
                    Drag to frame
                  </span>
                )}
              </div>
            )}

            {(view === 'picked' || view === 'hanging') && picked?.kind === 'raw' && (
              <NoPreview title="Ready to hang">This phone can’t preview this kind of photo. It will go up just as it is.</NoPreview>
            )}

            {view === 'hung' &&
              (print?.thumb ? (
                <img key={print.id} src={print.thumb} alt={print.caption ? `Your photo: ${print.caption}` : 'Your photo'} draggable={false} className="block aspect-[4/5] w-full object-cover select-none" />
              ) : (
                <NoPreview title="On the line">Your photo is in. This phone can’t preview that kind of file.</NoPreview>
              ))}
          </Print>
        </div>
      </div>

      <div className="relative mt-2 flex flex-col items-center text-center">
        {view === 'empty' && line.hung.length > 0 && (
          <button type="button" className={quiet} onClick={line.settle}>
            Back to your {line.hung.length > 1 ? 'photos' : 'photo'}
          </button>
        )}

        {(view === 'picked' || view === 'hanging') && (
          <div className="flex flex-wrap items-center justify-center gap-x-5">
            {/* The same framing as the drag, a tap at a time. */}
            {slides && view === 'picked' && (
              <div role="group" aria-label="Frame your photo" className="flex w-full justify-center gap-2">
                {([[2 * NUDGE, slides === 'x' ? 'left' : 'up'], [-2 * NUDGE, slides === 'x' ? 'right' : 'down']] as const).map(([by, way]) => (
                  <button key={way} type="button" aria-label={`Move the photo ${way}`} onClick={() => nudge(by)} className="grid size-11 cursor-pointer place-items-center rounded-full text-french-deep">
                    <HugeiconsIcon icon={ARROWS[way]} className="size-5" />
                  </button>
                ))}
              </div>
            )}
            <button type="button" className={quiet} disabled={view === 'hanging'} onClick={pick}>
              Choose another
            </button>
            <button type="button" className={quiet} disabled={view === 'hanging'} onClick={line.clear}>
              Take it off
            </button>
          </div>
        )}

        {view === 'hung' && (
          <>
            {line.hung.length > 1 && (
              <div role="group" aria-label="Your photos on our line" className="mb-1 flex justify-center gap-2">
                {line.hung.map((p, i) => (
                  <button
                    key={p.id}
                    type="button"
                    aria-label={`Show photo ${i + 1} of ${line.hung.length}`}
                    aria-current={i === line.shown ? 'true' : undefined}
                    onClick={() => {
                      line.setShown(i)
                      kick(i > line.shown ? 30 : -30)
                    }}
                    className="grid size-11 cursor-pointer place-items-center rounded-md"
                  >
                    <Thumb photo={p} className={`h-10 w-8 ${i === line.shown ? 'ring-2 ring-french ring-offset-2 ring-offset-linen' : 'opacity-70'}`} />
                  </button>
                ))}
              </div>
            )}
            <p className="mt-2 text-sm text-ink-soft">
              {line.hung.length === 1 ? 'Your photo is on our line.' : `${line.hung.length} of your photos are on our line.`}
              {line.full && ' That’s all three.'}
            </p>
            {!line.full && (
              <button type="button" className={quiet} onClick={line.another}>
                Hang another
              </button>
            )}
          </>
        )}
      </div>

      {(view === 'picked' || view === 'hanging') && (
        <div className="tap-row relative mt-2 border-t border-ink/10 pt-3">
          <Switch
            label="Show it on our home page too"
            description="Danica & Miguel choose which ones go up."
            checked={line.share}
            onChange={line.setShare}
            disabled={view === 'hanging'}
            color={PALETTE.french}
            theme="light"
          />
        </div>
      )}
    </div>
  )
}

/** The picture's place, for a photo this browser can't draw (HEIC outside Safari). */
function NoPreview({ title, children }: { title: string; children: string }) {
  return (
    <div className="grid aspect-[4/5] place-items-center bg-linear-to-b from-mist/60 to-linen px-3 text-center">
      <p className="text-sm leading-snug text-ink-soft">
        <span className="mb-1 block font-serif text-2xl leading-none text-ink">{title}</span>
        {children}
      </p>
    </div>
  )
}

/** A hung photo, small: the framed print itself, or a quiet tile when this device has no preview of it. */
export function Thumb({ photo, className = '' }: { photo: HungPhoto; className?: string }) {
  return photo.thumb ? (
    <img src={photo.thumb} alt="" draggable={false} className={`rounded-xs object-cover shadow-[0_2px_5px_rgb(22_50_79/0.18)] ${className}`} />
  ) : (
    <span aria-hidden className={`grid place-items-center rounded-xs bg-mist/60 font-serif text-french-deep shadow-[0_2px_5px_rgb(22_50_79/0.18)] ${className}`}>
      ♥
    </span>
  )
}

/** The line's panel: linen, like the RSVP's other cards, with the stage in it. */
export function PhotoCard({ line, className = '' }: { line: PhotoLine; className?: string }) {
  return (
    <div className={`relative isolate overflow-hidden rounded-3xl bg-linen/85 px-5 pt-3 pb-4 ${className}`}>
      <PhotoStage line={line} />
    </div>
  )
}

/** Said once, quietly, in the preview: nothing is sent anywhere. */
export function PhotoDemoNote({ line }: { line: PhotoLine }) {
  if (!line.demo) return null
  return <p className="text-center text-xs text-ink-soft">Preview mode: your photo stays on this device.</p>
}

/**
 * The photo line on the confirmation, for a guest who replied without a photo or wants to add
 * one: the same stage, in place, with its own button to hang (there is no footer here). With
 * photos already on the line it shows them, lit. (The page says for itself that the preview
 * keeps everything on the device.)
 */
export function PhotoSection({ code }: { code: string }) {
  const line = usePhotoLine(code)
  const some = line.hung.length > 0
  // The button to hang appears with the photo: bring it into view, with as little scrolling as it takes.
  const action = useRef<HTMLDivElement>(null)
  const picked = line.view === 'picked'
  useEffect(() => {
    if (!picked) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    action.current?.scrollIntoView({ block: 'nearest', behavior: reduced ? 'instant' : 'smooth' })
  }, [picked])
  return (
    <section id="send-photos" aria-labelledby="rsvp-photos" className="scroll-mt-6">
      <h2 id="rsvp-photos" className="px-1 font-serif text-3xl leading-tight text-french">
        {some ? (line.hung.length > 1 ? 'Your photos on our line' : 'Your photo on our line') : 'A photo with us?'}
      </h2>
      {line.view !== 'hung' && <p className="mt-1.5 px-1 text-ink-soft">{line.prompt?.ask ?? wedding.rsvp.photoPrompts[0]?.ask}</p>}
      <PhotoPromptTabs line={line} className="mt-3" />
      <PhotoCard line={line} className="mt-4" />
      {line.error && (
        <p key={line.error} role="alert" className="enter mx-auto mt-3 w-fit max-w-full rounded-[1.125rem] bg-ivory/90 px-4 py-1.5 text-center text-sm font-medium text-french shadow-[0_4px_14px_-6px_rgb(22_50_79/0.3)]">
          {line.error}
        </p>
      )}
      {(line.view === 'picked' || line.view === 'hanging') && (
        <div ref={action} className="scroll-mb-6 pt-4">
          <GlassButton size="lg" material="tinted" className="w-full bg-french text-ivory" icon={<HugeiconsIcon icon={ArrowUp02Icon} />} disabled={line.view === 'hanging'} onClick={() => void line.hang()}>
            {line.view === 'hanging' ? 'Hanging it up' : 'Hang it up'}
          </GlassButton>
        </div>
      )}
    </section>
  )
}
