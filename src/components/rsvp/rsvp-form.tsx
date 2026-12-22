import { ArrowLeft02Icon, ArrowRight02Icon, ArrowUp02Icon, Cancel01Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { Field, FieldLabel } from '@ui-sdk/react/field'
import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode, type Ref } from 'react'
import { flushSync } from 'react-dom'

import { GlassButton, GlassSlideToConfirm, GlassTabs } from '@/components/liquid-glass'
import { Checkbox } from '@/components/liquid-glass/controls/Checkbox'
import { Switch } from '@/components/liquid-glass/controls/Switch'
import { GlassInput } from '@/components/liquid-glass/glass-input'
import { GlassSelect } from '@/components/liquid-glass/glass-select'
import { pullPage, sweepFrom, sweepPage, warmSweep } from '@/components/liquid-glass/glass-sweep'
import { wedding } from '@/content/wedding'
import { formatLongDate, formatShortDate } from '@/lib/format'
import { PALETTE, SWEEP_COLORS } from '@/lib/palette'
import { LIMITS, RsvpError, replyProblem, rsvpBackend, type Lookup, type Party, type Reply, type SavedReply } from '@/lib/rsvp'

import { PhotoCard, PhotoDemoNote, PhotoPromptTabs } from './photo-line'
import { ReplySummary } from './reply-summary'
import { usePhotoLine } from './use-photo-line'

// ── The draft: what the guest has chosen so far, in the form's own terms ──────────────────

type GuestDraft = { attending: 'yes' | 'no' | null; meal: string | null; needs: boolean; dietary: string[]; dietaryNote: string }
type Draft = {
  guests: Record<string, GuestDraft>
  bringing: boolean
  plusOne: { name: string; meal: string | null; needs: boolean; dietary: string[] }
  song: string
  message: string
  email: string
}

/** A fresh draft, or the reply already sent, ready to change. */
function draftFrom({ party, reply }: Lookup): Draft {
  return {
    guests: Object.fromEntries(
      party.guests.map((g) => {
        const r = reply?.guests.find((x) => x.guestId === g.id)
        return [g.id, { attending: r ? (r.attending ? 'yes' : 'no') : null, meal: r?.meal ?? null, needs: !!(r?.dietary.length || r?.dietaryNote), dietary: r?.dietary ?? [], dietaryNote: r?.dietaryNote ?? '' }]
      }),
    ),
    bringing: !!reply?.plusOne,
    plusOne: { name: reply?.plusOne?.name ?? '', meal: reply?.plusOne?.meal ?? null, needs: !!reply?.plusOne?.dietary.length, dietary: reply?.plusOne?.dietary ?? [] },
    song: reply?.song ?? '',
    message: reply?.message ?? '',
    email: reply?.email ?? '',
  }
}

/** The reply to send: only what applies (no meal for a guest who declines, no guest if nobody comes). */
function replyFrom(party: Party, d: Draft): Reply {
  const anyone = party.guests.some((g) => d.guests[g.id]?.attending === 'yes')
  return {
    guests: party.guests.map((g) => {
      const x = d.guests[g.id]
      const attending = x?.attending === 'yes'
      return {
        guestId: g.id,
        attending,
        meal: attending ? (x?.meal ?? null) : null,
        dietary: attending && x?.needs ? x.dietary : [],
        dietaryNote: attending && x?.needs ? x.dietaryNote.trim() : '',
      }
    }),
    plusOne: party.plusOneAllowed && anyone && d.bringing ? { name: d.plusOne.name.trim(), meal: d.plusOne.meal, dietary: d.plusOne.needs ? d.plusOne.dietary : [] } : null,
    song: d.song.trim(),
    message: d.message.trim(),
    email: d.email.trim(),
  }
}

/** The question beside its answers, from 48rem up; the footer keeps to the same two columns. */
const COLUMNS = 'md:grid md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-x-12 lg:gap-x-20'

type Step = 'attending' | 'dinner' | 'extras' | 'photo' | 'review'

/**
 * What the phone keyboard's Return key does in a field (the steps aren't forms, so it would do
 * nothing): the next field, Continue, or just put the keyboard away. Pair with `enterKeyHint`.
 */
const onReturn = (then: (input: HTMLInputElement) => void) => (event: KeyboardEvent<HTMLInputElement>) => {
  if (event.key !== 'Enter' || event.nativeEvent.isComposing) return
  event.preventDefault()
  then(event.currentTarget)
}
const done = onReturn((input) => input.blur())

/**
 * The reply, one question per screen, like an app: who is coming, dinner, a few extras, a photo
 * for the couple's line (optional: `PhotoStage`), and a last look before the slide that sends
 * it. Back and Continue sit at the foot of each step.
 */
export function RsvpForm({ lookup, onSent, onExit }: { lookup: Lookup; onSent: (saved: SavedReply) => void; onExit: () => void }) {
  const { party } = lookup
  const [draft, setDraft] = useState(() => draftFrom(lookup))
  const [index, setIndex] = useState(0)
  const [problem, setProblem] = useState('')
  // The slider locks itself. Keep this review mounted too, so Back can't create a
  // second, unlocked slider while the first reply is being saved or the wave is running.
  const [sending, setSending] = useState(false)
  // Each step's question takes the focus as it comes (and when the form opens), so a screen
  // reader reads it and the keyboard goes on from it, not from the buttons at the foot.
  const heading = useRef<HTMLHeadingElement>(null)

  const anyone = party.guests.some((g) => draft.guests[g.id]?.attending === 'yes')
  const steps: Step[] = anyone ? ['attending', 'dinner', 'extras', 'photo', 'review'] : ['attending', 'extras', 'photo', 'review']
  const at = Math.min(index, steps.length - 1)
  const step = steps[at]
  const reply = replyFrom(party, draft)
  // The photo line outlives its step (each step's screen is built afresh), so a photo picked and
  // not yet hung is still there after a look back at an earlier question.
  const line = usePhotoLine(party.code)
  const hanging = line.view === 'hanging'
  // With a photo in the print the step's button turns to "Hang it up": bring it into view, with
  // as little scrolling as it takes, so the guest never has to look for what comes next.
  const foot = useRef<HTMLElement>(null)
  const picked = step === 'photo' && line.view === 'picked'
  useEffect(() => {
    if (!picked) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    foot.current?.scrollIntoView({ block: 'nearest', behavior: reduced ? 'instant' : 'smooth' })
  }, [picked])
  useEffect(() => {
    heading.current?.focus({ preventScroll: true })
  }, [step])

  // Any change answers the message about what was missing (or about a send that failed).
  const set = (patch: Partial<Draft>) => {
    setProblem('')
    setDraft((d) => ({ ...d, ...patch }))
  }
  const setGuest = (id: string, patch: Partial<GuestDraft>) => {
    setProblem('')
    setDraft((d) => ({ ...d, guests: { ...d.guests, [id]: { ...d.guests[id], ...patch } } }))
  }

  /** What stops the guest from going on, in words, or '' when nothing does. */
  const blocker = (s: Step): string => {
    if (s === 'attending') {
      const open = party.guests.find((g) => !draft.guests[g.id]?.attending)
      return open ? `Let us know whether ${open.name} can make it.` : ''
    }
    if (s === 'dinner') {
      const hungry = party.guests.find((g) => draft.guests[g.id]?.attending === 'yes' && wedding.rsvp.meals && !draft.guests[g.id]?.meal)
      if (hungry) return `Choose a meal for ${hungry.name}.`
      if (party.plusOneAllowed && draft.bringing) {
        if (!draft.plusOne.name.trim()) return 'Add the extra guest’s name.'
        if (wedding.rsvp.meals && !draft.plusOne.meal) return `Choose a meal for ${draft.plusOne.name.trim()}.`
      }
      return ''
    }
    if (s === 'extras') return draft.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.email.trim()) ? 'Check the email address, or leave it empty.' : ''
    // A photo is a gift, never a condition: the step always lets the guest on.
    if (s === 'photo') return ''
    return replyProblem(party, reply) ?? ''
  }

  const go = (to: number) => {
    setProblem('')
    setIndex(to)
    window.scrollTo({ top: 0 })
  }
  const next = () => {
    const stop = blocker(step)
    if (stop) setProblem(stop)
    else go(at + 1)
  }
  const back = () => (at === 0 ? onExit() : go(at - 1))
  // What the pill over the buttons says: what is missing, or why a photo didn't go up.
  const notice = problem || (step === 'photo' ? line.error : '')

  return (
    <div className="flex min-h-svh flex-col">
      <header className="wrap pt-safe flex items-center gap-3 px-5 md:px-0 md:pt-14 short:pt-5">
        <GlassButton size="md" material="tinted" aria-label="Close the RSVP" className="h-11! w-11 bg-white !px-0 text-ink" disabled={sending || hanging} onClick={onExit}>
          <HugeiconsIcon icon={Cancel01Icon} />
        </GlassButton>
        <p className="min-w-0 flex-1 truncate text-sm font-medium text-ink">{party.label}</p>
      </header>
      <div className="wrap mt-4 flex gap-1.5 px-5 md:px-0 short:mt-2" aria-hidden>
        {steps.map((s, i) => (
          <span key={s} className={`h-1 flex-1 rounded-full transition-colors duration-500 ${i <= at ? 'bg-french' : 'bg-french/15'}`} />
        ))}
      </div>
      <p className="sr-only" aria-live="polite">
        Step {at + 1} of {steps.length}
      </p>

      {/* Room at its foot for the message over the buttons (up to two lines), so at the end of a
          long step it never covers the last of the step. From 48rem up the question stands on the
          left and its answers, with the buttons under them, on the right. */}
      <section key={step} className={`rsvp-step wrap flex-1 px-5 pt-7 pb-20 md:flex-none md:px-0 md:pt-14 short:pt-5 short:pb-16 ${COLUMNS}`}>
        {step === 'attending' && (
          <>
            <StepTitle ref={heading} title="Will you join us?" lead={`${formatLongDate(wedding.startsAt)} · ${wedding.city}`} />
            <ul className="mt-6 flex flex-col gap-3 md:mt-0">
              {party.guests.map((g) => (
                <li key={g.id} className="flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-linen/85 py-3 pr-3 pl-5">
                  <p className="min-w-[min(100%,7rem)] flex-1 font-serif text-2xl leading-tight wrap-anywhere text-ink">{g.name}</p>
                  <GlassTabs
                    aria-label={`Is ${g.name} coming?`}
                    size="lg"
                    value={draft.guests[g.id]?.attending ?? null}
                    onValueChange={(attending) => setGuest(g.id, { attending })}
                    options={[
                      { value: 'yes', label: 'Yes' },
                      { value: 'no', label: 'No' },
                    ]}
                    highlightClassName="bg-white"
                    className="tap-tabs shrink-0 bg-ivory!"
                  />
                </li>
              ))}
            </ul>
          </>
        )}

        {step === 'dinner' && (
          <>
            <StepTitle ref={heading} title="Dinner" lead={wedding.rsvp.meals ? 'A meal for each guest, and anything we should know.' : 'Anything we should know about what you eat?'} />
            <div className="mt-6 flex flex-col gap-3 md:mt-0">
              {party.guests
                .filter((g) => draft.guests[g.id]?.attending === 'yes')
                .map((g) => {
                  const x = draft.guests[g.id]
                  return (
                    <Card key={g.id} title={g.name}>
                      {wedding.rsvp.meals && (
                        <GlassSelect tempo="quick" label="Meal" placeholder="Choose a meal" value={x.meal} onValueChange={(meal) => setGuest(g.id, { meal })} options={wedding.rsvp.meals} className="w-full" />
                      )}
                      <Needs
                        name={g.name}
                        needs={x.needs}
                        dietary={x.dietary}
                        note={x.dietaryNote}
                        onNeeds={(needs) => setGuest(g.id, { needs })}
                        onDietary={(dietary) => setGuest(g.id, { dietary })}
                        onNote={(dietaryNote) => setGuest(g.id, { dietaryNote })}
                      />
                    </Card>
                  )
                })}
              {party.plusOneAllowed && (
                <Card title="Is anyone else coming with you?">
                  <div className="tap-row -my-2">
                    <Switch label="Yes, one more guest" checked={draft.bringing} onChange={(bringing) => set({ bringing })} color={PALETTE.french} theme="light" />
                  </div>
                  {draft.bringing && (
                    <>
                      <Field name="plus-one" className="flex flex-col gap-2">
                        <FieldLabel className="px-1 text-sm font-medium text-ink">Their name</FieldLabel>
                        <GlassInput
                          size="lg"
                          tint={0.38}
                          autoComplete="off"
                          autoCapitalize="words"
                          enterKeyHint="done"
                          onKeyDown={done}
                          maxLength={LIMITS.plusOneName}
                          value={draft.plusOne.name}
                          onValueChange={(name) => set({ plusOne: { ...draft.plusOne, name } })}
                          clearLabel="Clear name"
                          className="w-full"
                        />
                      </Field>
                      {wedding.rsvp.meals && (
                        <GlassSelect
                          tempo="quick"
                          label="Their meal"
                          placeholder="Choose a meal"
                          value={draft.plusOne.meal}
                          onValueChange={(meal) => set({ plusOne: { ...draft.plusOne, meal } })}
                          options={wedding.rsvp.meals}
                          className="w-full"
                        />
                      )}
                    </>
                  )}
                </Card>
              )}
            </div>
          </>
        )}

        {step === 'extras' && (
          <>
            <StepTitle ref={heading} title={anyone ? 'A few last things' : 'Anything to tell us?'} lead="All optional." />
            <div className="mt-6 flex flex-col gap-6 md:mt-0">
              {anyone && (
                <Field name="song" className="flex flex-col gap-2">
                  <FieldLabel className="px-1 text-sm font-medium text-ink">A song that gets you dancing</FieldLabel>
                  <GlassInput
                    size="lg"
                    tint={0.38}
                    autoComplete="off"
                    enterKeyHint="next"
                    onKeyDown={onReturn(() => document.getElementById('rsvp-note')?.focus())}
                    maxLength={LIMITS.song}
                    placeholder="Artist – song"
                    value={draft.song}
                    onValueChange={(song) => set({ song })}
                    clearLabel="Clear song"
                    className="w-full"
                  />
                </Field>
              )}
              <div className="flex flex-col gap-2">
                <label htmlFor="rsvp-note" className="px-1 text-sm font-medium text-ink">
                  A note for us
                </label>
                <textarea
                  id="rsvp-note"
                  rows={4}
                  maxLength={LIMITS.message}
                  value={draft.message}
                  onChange={(e) => set({ message: e.target.value })}
                  placeholder="Wishes, advice, a memory…"
                  className="w-full resize-none rounded-[1.5rem] border border-ink/10 bg-linen/85 p-4 text-base text-ink placeholder:text-ink-soft"
                />
              </div>
              <Field name="email" className="flex flex-col gap-2">
                <FieldLabel className="px-1 text-sm font-medium text-ink">Email, for news about the day</FieldLabel>
                <GlassInput
                  size="lg"
                  tint={0.38}
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  enterKeyHint="next"
                  onKeyDown={onReturn((input) => {
                    input.blur()
                    next()
                  })}
                  maxLength={LIMITS.email}
                  placeholder="you@example.com"
                  value={draft.email}
                  onValueChange={(email) => set({ email })}
                  clearLabel="Clear email"
                  className="w-full"
                />
              </Field>
            </div>
          </>
        )}

        {step === 'photo' && (
          <>
            <StepTitle
              ref={heading}
              title="A photo with us?"
              lead={line.view === 'hung' ? 'Thank you! It’s up on our line, with the lights on.' : (line.prompt?.ask ?? 'Hang a photo of you with Danica, Miguel, or both of us on our line.')}
            />
            <div>
              <PhotoPromptTabs line={line} className="mt-5 md:mt-0" />
              <PhotoCard line={line} className="mt-4" />
              <div className="mt-3 flex flex-col gap-1.5">
                {line.view === 'empty' && line.hung.length === 0 && <p className="text-center text-sm text-ink-soft">No photo to hand? Continue, and add one later from your confirmation.</p>}
                <PhotoDemoNote line={line} />
              </div>
            </div>
          </>
        )}

        {step === 'review' && (
          <>
            <StepTitle ref={heading} title="Ready to send?" lead={`Check your reply, then slide to send it. You can change it until ${formatShortDate(wedding.rsvp.deadline)}.`} />
            <div className="mt-6 md:mt-0">
              <ReplySummary party={party} reply={reply} photos={line.hung} />
            </div>
          </>
        )}
      </section>

      {/* Back, and Continue or the slide that sends the reply, at the foot of the step. In the page,
          not pinned: a pinned bar near the bottom edge makes iOS 26 Safari paint a solid band
          behind its toolbar. */}
      <footer ref={foot} className={`wrap px-5 md:px-0 pb-[calc(env(safe-area-inset-bottom)+2rem)] md:pb-16 short:pb-[max(env(safe-area-inset-bottom),1.5rem)] ${COLUMNS}`}>
        <div className="relative flex items-start gap-2 md:col-start-2">
          {/* What stops the guest lies over the room above the buttons: it takes none, so the
              buttons never move under the thumb. */}
          {notice && (
            <p
              key={notice}
              role="alert"
              className="enter absolute inset-x-0 bottom-full mx-auto mb-3 w-fit max-w-full rounded-[1.125rem] bg-ivory/90 px-4 py-1.5 text-center text-sm font-medium text-french shadow-[0_4px_14px_-6px_rgb(22_50_79/0.3)] backdrop-blur-md"
            >
              {notice}
            </p>
          )}
          <GlassButton size="lg" material="tinted" aria-label={at === 0 ? 'Close the RSVP' : 'Back'} className="w-12 shrink-0 bg-white !px-0 text-ink" disabled={sending || hanging} onClick={back}>
            <HugeiconsIcon icon={ArrowLeft02Icon} />
          </GlassButton>
          {step === 'review' ? (
            <SendSlide
              code={party.code}
              reply={reply}
              sending={sending}
              onSent={onSent}
              onSending={() => {
                setProblem('')
                setSending(true)
              }}
              onError={(message) => {
                setSending(false)
                setProblem(message)
              }}
            />
          ) : step === 'photo' && (line.view === 'picked' || hanging) ? (
            // With a photo in the print, the step's one button hangs it; Continue comes back once it is up (or taken off).
            <GlassButton size="lg" material="tinted" className="flex-1 bg-french text-ivory" icon={<HugeiconsIcon icon={ArrowUp02Icon} />} disabled={hanging} onClick={() => void line.hang()}>
              {hanging ? 'Hanging it up' : 'Hang it up'}
            </GlassButton>
          ) : (
            <GlassButton size="lg" material="tinted" className="flex-1 bg-french text-ivory" icon={<HugeiconsIcon icon={ArrowRight02Icon} />} onClick={next}>
              Continue
            </GlassButton>
          )}
        </div>
      </footer>
    </div>
  )
}

function StepTitle({ title, lead, ref }: { title: string; lead?: string; ref?: Ref<HTMLHeadingElement> }) {
  return (
    <div>
      <h1 ref={ref} tabIndex={-1} className="font-serif text-title text-french outline-none">
        {title}
      </h1>
      {lead && <p className="mt-2 text-ink-soft md:mt-4 md:text-lead">{lead}</p>}
    </div>
  )
}

/** A plain panel of its own: glass is for the controls in it, never the panel. */
function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-4 rounded-3xl bg-linen/85 p-5">
      <p className="font-serif text-2xl leading-tight text-ink">{title}</p>
      {children}
    </div>
  )
}

function Needs(props: { name: string; needs: boolean; dietary: string[]; note: string; onNeeds: (v: boolean) => void; onDietary: (v: string[]) => void; onNote: (v: string) => void }) {
  return (
    <>
      <div className="tap-row -my-2">
        <Switch label="Dietary needs or allergies" checked={props.needs} onChange={props.onNeeds} color={PALETTE.french} theme="light" />
      </div>
      {props.needs && (
        <>
          <div className="tap-row grid grid-cols-2 gap-x-3 pl-2.5">
            {wedding.rsvp.dietary.map((d) => (
              <Checkbox
                key={d.value}
                label={d.label}
                checked={props.dietary.includes(d.value)}
                onChange={(on) => props.onDietary(on ? [...props.dietary, d.value] : props.dietary.filter((v) => v !== d.value))}
                color={PALETTE.french}
                theme="light"
              />
            ))}
          </div>
          <Field name={`note-${props.name}`} className="flex flex-col gap-2">
            <FieldLabel className="px-1 text-sm font-medium text-ink">Anything else we should know?</FieldLabel>
            <GlassInput size="lg" tint={0.38} autoComplete="off" enterKeyHint="done" onKeyDown={done} maxLength={LIMITS.dietaryNote} value={props.note} onValueChange={props.onNote} clearLabel="Clear note" className="w-full" />
          </Field>
        </>
      )}
    </>
  )
}

/** Why the reply wasn't sent, in words a guest can act on. */
function notSent(error: unknown) {
  if (!(error instanceof RsvpError)) return 'Your reply wasn’t sent. Please try again in a moment.'
  return error.reason === 'closed' ? `${error.message} ${wedding.rsvp.help}` : error.message
}

/**
 * The one deliberate gesture of the site. The page leans in as the thumb is pulled; once the
 * reply is saved, a wave in the wedding's colours turns the page into the confirmation. Where
 * the wave can't play (reduced motion, no WebGL, no view transitions) the page just turns.
 * If it isn't saved, the thumb springs back and `onError` says why, in the step's own message
 * above the buttons (a toast would need a toaster pinned to the screen). For a guest who can't
 * drag, a plain button under the slide sends the same reply.
 */
function SendSlide({ code, reply, sending, onSent, onSending, onError }: {
  code: string
  reply: Reply
  sending: boolean
  onSent: (saved: SavedReply) => void
  onSending: () => void
  onError: (message: string) => void
}) {
  const box = useRef<HTMLDivElement>(null)
  const [tapped, setTapped] = useState(false)
  const slider = () => box.current?.querySelector('[role="slider"]') ?? null
  useEffect(() => {
    const control = slider()
    if (!control) return
    // Guests can reach the thumb before pullPage's delayed warm-up. Prepare the same
    // centre-originating wave during idle time as soon as review is on screen.
    const cancelWarm = warmSweep(control, 'center')
    const stopPull = pullPage(control, 'center')
    return () => {
      cancelWarm()
      stopPull()
    }
  }, [])

  const send = () => {
    onSending()
    const result: { saved?: SavedReply } = {}
    const work = rsvpBackend()
      .submit(code, reply)
      .then((saved) => {
        result.saved = saved
      })
    const change = () => {
      if (result.saved) flushSync(() => onSent(result.saved!))
    }
    const control = slider()
    if (!control || !sweepPage({ ...sweepFrom(control, 'center'), colors: SWEEP_COLORS, tune: { gather: 750 }, work, change })) work.then(change, () => {})
    // The slide shows its spinner until the reply is saved, and springs back if it isn't.
    return work
  }

  const tap = () => {
    setTapped(true)
    send().catch((error: unknown) => {
      setTapped(false)
      onError(notSent(error))
    })
  }

  return (
    <div ref={box} data-sweep-keep="" className="min-w-0 flex-1 text-center">
      <GlassSlideToConfirm
        size="md"
        fillClassName="bg-french text-ivory"
        pendingLabel="Sending"
        disabled={tapped}
        successLabel="Sent"
        errorLabel="Not sent. Slide again"
        onConfirm={send}
        onConfirmError={(error) => onError(notSent(error))}
      >
        Slide to send
      </GlassSlideToConfirm>
      <button type="button" disabled={sending} onClick={tap} className="mt-1 min-h-11 cursor-pointer px-3 text-sm text-ink-soft underline underline-offset-4 disabled:cursor-default">
        {tapped ? 'Sending…' : 'Or tap here to send'}
      </button>
    </div>
  )
}
