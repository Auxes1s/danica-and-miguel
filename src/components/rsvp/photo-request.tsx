import { ArrowUpRight01Icon, Tick02Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { useRef, useState, type CSSProperties } from 'react'

import { GlassButton, GlassCard, GlassTabs } from '@/components/liquid-glass'
import { FairyLights } from '@/components/site/fairy-lights'
import { Sparks } from '@/components/site/sparks'
import { EmptyPicture, Peg, Print, TwineCord, TwinePin } from '@/components/site/twine'
import { WildflowerSprig } from '@/components/site/wildflower-sprig'
import { wedding } from '@/content/wedding'
import { photosSent, rememberPhotosSent, type Party } from '@/lib/rsvp'

// The line across the top of the card, in FairyLights' own box (400 × 100, ends 10 down), so the
// twine and the string of lights hang as one.
const TOP = 10
const SAG = 0.5
const CONTROL_Y = TOP + SAG * (100 - TOP) * 2
const TWINE = `M0 ${TOP} Q200 ${CONTROL_Y} 400 ${TOP}`
/** Where along the line the print is pegged (0 to 1, left to right), and how high the line is there (percent). */
const PEG = 0.72
const PEG_Y = (1 - PEG) ** 2 * TOP + 2 * (1 - PEG) * PEG * CONTROL_Y + PEG ** 2 * TOP
/** Bulbs on the string, and the pause between one lighting and the next. */
const BULBS = 9
const STEP = 150

/** The guests on the invitation by first name, as people sign a card: "Riley", "Alex & Jordan". */
function firstNames(party: Party) {
  const names = party.guests.map((g) => g.name.trim().split(/\s+/)[0]).filter(Boolean)
  if (names.length < 2) return names[0] ?? ''
  return `${names.slice(0, -1).join(', ')} & ${names.at(-1)}`
}

/** `away`: the Dropbox request was opened. `sent`: "Sent" was tapped just now. `kept`: on an earlier visit. */
type Stage = 'idle' | 'away' | 'sent' | 'kept'

/**
 * The confirmation's invitation to send photos to the couple's private album (a Dropbox File
 * Request), with an empty print pegged on the home page's twine, captioned with the guests' names.
 * Tabs swap which photo the couple asks for (`wedding.rsvp.photoPrompts`).
 * Back from Dropbox, the guest taps "Sent": the print fills in, the lights come on one by one,
 * sparks fly and the note from their reply (`note`) is written under the print. The site only knows
 * of the tap, never whether an upload landed, and says nothing more.
 */
export function PhotoRequest({ party, note = '' }: { party: Party; note?: string }) {
  const { photoRequestUrl, photoPrompts } = wedding.rsvp
  // The confirmation only ever renders in the browser, so this device's memory can be read at once.
  const [stage, setStage] = useState<Stage>(() => (photosSent(party.code) ? 'kept' : 'idle'))
  const [promptId, setPromptId] = useState(photoPrompts[0]?.id)
  const thanks = useRef<HTMLParagraphElement>(null)
  if (!photoRequestUrl) return null

  const names = firstNames(party)
  const lit = stage === 'sent' || stage === 'kept'
  const prompt = photoPrompts.find((p) => p.id === promptId) ?? photoPrompts[0]
  const words = note.trim()
  const markSent = () => {
    rememberPhotosSent(party.code)
    setStage('sent')
    // The button goes; the thanks takes its focus, and is read out.
    requestAnimationFrame(() => thanks.current?.focus({ preventScroll: true }))
  }

  return (
    <section id="send-photos" aria-labelledby="rsvp-photos" className="relative isolate scroll-mt-6 overflow-hidden rounded-[1.75rem] bg-linear-to-br from-french-deep via-french to-mist p-3">
      <WildflowerSprig width={112} className="right-0 -bottom-6 -z-10" />

      <div className="relative mx-1 pb-4">
        <div aria-hidden data-lights-off={lit ? undefined : ''} className="pointer-events-none absolute inset-x-0 top-1 h-24">
          {/* Left out once lit on an earlier visit, `on` keeps the bulbs dark until "Sent" (see styles.css). */}
          <FairyLights className="inset-0 h-full w-full" count={BULBS} sag={SAG} step={STEP} on={stage === 'kept' ? undefined : 500} wire="var(--color-gold)" />
          <svg viewBox="0 0 400 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible">
            <TwineCord d={TWINE} />
          </svg>
          <TwinePin left="0%" top={`${TOP}%`} />
          <TwinePin left="100%" top={`${TOP}%`} />
        </div>

        <h2 id="rsvp-photos" className="absolute top-[4.6rem] left-2 font-serif text-[2.2rem] leading-[0.98] text-ivory" style={{ width: `calc(${PEG * 100}% - 4.75rem)` }}>
          A photo <span className="block">of us</span> <em className="block text-champagne">together</em>
        </h2>

        <div className="relative w-[7.5rem]" style={{ marginLeft: `calc(${PEG * 100}% - 3.75rem)`, paddingTop: `calc(0.25rem + 6rem * ${PEG_Y / 100})` }}>
          <div className={`relative origin-top pt-3 ${stage === 'sent' ? 'tug' : ''}`} style={{ rotate: '3deg', '--photo-tilt': '3deg' } as CSSProperties}>
            <Peg />
            <Print caption={`${names || 'You'} + us`} captionClassName="text-lg text-ink">
              <EmptyPicture filled={lit}>
                {!lit && <span aria-hidden className="absolute inset-0 grid place-items-center font-serif text-3xl text-gold/70">+</span>}
              </EmptyPicture>
            </Print>
            {stage === 'sent' && (
              <div className="pointer-events-none absolute inset-x-0 top-0 h-[84%]">
                <Sparks count={14} reach={96} delay={250} />
              </div>
            )}
          </div>
        </div>

        {/* The guest's own words, already shown in the reply above: here they caption the print. Kept clear of the sprig's flower on the right. */}
        {lit && words && (
          <p aria-hidden className={`mt-4 line-clamp-3 pr-12 pl-2 font-serif text-[1.3rem] leading-snug text-ivory italic ${stage === 'sent' ? 'enter' : ''}`} style={{ '--after': '900ms' } as CSSProperties}>
            {words}
          </p>
        )}
      </div>

      <GlassCard tint={0.72} className="relative rounded-[1.15rem] p-4">
        {lit ? (
          <>
            <p ref={thanks} tabIndex={-1} role="status" className="outline-none">
              <span className="block font-serif text-[1.75rem] leading-tight text-french-deep">Thank you{names ? `, ${names}` : ''}!</span>
              <span className="mt-1 block text-[0.9375rem] leading-relaxed text-ink">Your print is up on our line now.</span>
            </p>
            <p className="mt-2 text-sm text-ink-soft">
              Didn’t finish uploading, or found more?{' '}
              <a href={photoRequestUrl} target="_blank" rel="noopener noreferrer" className="font-medium text-french-deep underline underline-offset-4">
                Send them on Dropbox<span className="sr-only"> (opens in a new tab)</span>
              </a>
            </p>
          </>
        ) : (
          <>
            {photoPrompts.length > 1 && (
              <GlassTabs
                aria-label="Which photo"
                size="sm"
                value={prompt?.id}
                onValueChange={setPromptId}
                options={photoPrompts.map((p) => ({ value: p.id, label: p.tab }))}
                highlightClassName="bg-white"
                className="mb-3 !bg-ivory/90"
              />
            )}
            {/* Three lines tall at phone width, so the button below stays put as the ask changes. */}
            <p key={prompt?.id} className="min-h-[4.6rem] animate-[fade_450ms_var(--ease-out)_both] text-[0.9375rem] leading-relaxed text-ink">
              {prompt?.ask} We’d love a copy for our private album.
            </p>
            <GlassButton asChild size="lg" material="tinted" className="mt-4 max-w-full bg-french-deep text-ivory max-[22rem]:px-3" icon={<HugeiconsIcon icon={ArrowUpRight01Icon} />}>
              <a href={photoRequestUrl} target="_blank" rel="noopener noreferrer" onClick={() => setStage('away')}>
                Send photos on Dropbox<span className="sr-only"> (opens in a new tab)</span>
              </a>
            </GlassButton>
            {stage === 'away' ? (
              <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2">
                <GlassButton size="lg" tint={0.35} onClick={markSent} icon={<HugeiconsIcon icon={Tick02Icon} />} iconPosition="start">
                  Sent
                </GlassButton>
                <p className="min-w-0 flex-1 basis-40 text-sm text-ink-soft">Back from Dropbox? Tap Sent once they’re up.</p>
              </div>
            ) : (
              <p className="mt-2 text-sm text-ink-soft">Use your RSVP name so we know who sent it.</p>
            )}
          </>
        )}
      </GlassCard>
    </section>
  )
}
