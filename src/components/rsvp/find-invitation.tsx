import { Key01Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { Field, FieldLabel } from '@ui-sdk/react/field'
import { useLayoutEffect, useRef, useState } from 'react'

import { GlassButton } from '@/components/liquid-glass'
import { GlassInput, GlassInputError } from '@/components/liquid-glass/glass-input'
import { followGlass } from '@/components/liquid-glass/glass-layer'
import { WRAP_MESSAGE } from '@/components/site/wrap-message'
import { useMounted } from '@/components/site/use-mounted'
import { wedding } from '@/content/wedding'
import { formatLongDate } from '@/lib/format'
import { DEMO_PARTIES } from '@/lib/rsvp/demo'
import { rsvpBackend, rsvpClosed } from '@/lib/rsvp'

/**
 * The way in: the code printed on the invitation. A QR code on the card can carry it in the
 * link (…/rsvp?code=…); `opening` is such a code (or the one this device remembers) while it
 * opens: the field shows it and the button says so.
 *
 * Prerendered, so the field is there from the first paint (and, before the script has woken,
 * the form still works: it submits ?code=… to this page). Whether replies have closed depends on
 * the clock, so that is decided after mount.
 *
 * `onFind` resolves with an error to show, or null once the invitation opened.
 */
export function FindInvitation({ onFind, initialError, opening }: { onFind: (code: string) => Promise<string | null>; initialError?: string; opening?: string }) {
  const [code, setCode] = useState('')
  const [error, setError] = useState(initialError ?? '')
  const [busy, setBusy] = useState(false)
  const demo = rsvpBackend().kind === 'demo'
  const mounted = useMounted()
  const waiting = busy || !!opening

  // A code typed before the script woke (the form is prerendered) would be emptied as the page
  // hydrates: it is read during hydration, while the field still holds it, and put back before
  // the next paint. (Reading the page here renders nothing, so the hydration still matches.)
  const [typedEarly] = useState(() => (typeof document === 'undefined' ? '' : (document.querySelector<HTMLInputElement>('form input[name="code"]')?.value ?? '')))
  useLayoutEffect(() => {
    if (typedEarly) setCode(typedEarly)
  }, [typedEarly])

  // The message under the field takes no room of its own (the kit's pill floats). One line fits
  // in the gap above the button; a longer one wraps, and the button and the line under it move
  // down out of its way while it shows, by a transform, with the glass told it moves (as the
  // kit's own example does).
  const message = useRef<HTMLDivElement>(null)
  const below = useRef<HTMLDivElement>(null)
  const [drop, setDrop] = useState(0)
  useLayoutEffect(() => {
    if (below.current) followGlass(below.current)
  }, [drop])
  const makeRoom = (shown: boolean) => {
    const pills = message.current?.querySelectorAll<HTMLElement>('[aria-hidden] > span')
    const height = shown && pills?.length ? pills[pills.length - 1].offsetHeight : 0
    // The pill starts 12px under the field and the button 64px under it: keep 14px between them.
    setDrop(Math.max(0, height - 38))
  }

  const find = async (value: string) => {
    if (waiting) return
    setBusy(true)
    setError('')
    const problem = await onFind(value)
    setBusy(false)
    if (problem) setError(problem)
  }

  if (mounted && rsvpClosed()) {
    return (
      <div className="enter mt-8 rounded-3xl bg-linen/85 p-5 md:mt-3 lg:p-8">
        <p className="font-serif text-2xl text-ink">Replies have closed</p>
        <p className="mt-2 text-ink-soft">The deadline was {formatLongDate(wedding.rsvp.deadline)}. If something has changed, get in touch: {wedding.rsvp.help}</p>
      </div>
    )
  }

  return (
    <div>
      <form
        className="rsvp-step mt-10 flex flex-col gap-4 md:mt-3"
        onSubmit={(event) => {
          event.preventDefault()
          void find(code)
        }}
      >
        {/* Relative: the label and the message are placed off the Field, which is what shakes. */}
        <Field name="code" invalid={!!error} className="relative">
          <FieldLabel className="mb-2 block px-1 text-sm font-medium text-ink">Your invitation code</FieldLabel>
          <GlassInput
            size="lg"
            tint={0.38}
            required
            autoComplete="off"
            autoCapitalize="characters"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="go"
            maxLength={16}
            placeholder="e.g. ABCD2345"
            clearLabel="Clear code"
            start={<HugeiconsIcon icon={Key01Icon} />}
            value={opening ?? code}
            onValueChange={(next) => {
              setCode(next)
              if (error) setError('')
            }}
            className="w-full"
            inputClassName="tracking-[0.2em] uppercase placeholder:tracking-normal placeholder:normal-case"
          />
          <div className="absolute inset-x-0 top-full mt-2">
            <GlassInputError match="valueMissing" className={WRAP_MESSAGE}>
              Enter the code from your invitation.
            </GlassInputError>
            <div ref={message}>
              {error && (
                <GlassInputError match hideAfter={0} onShownChange={makeRoom} className={WRAP_MESSAGE}>
                  {error}
                </GlassInputError>
              )}
            </div>
          </div>
        </Field>
        <div
          ref={below}
          className="mt-12 flex flex-col gap-4 transition-[translate] duration-[250ms] ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:transition-none"
          style={drop ? { translate: `0 ${drop}px` } : undefined}
        >
          <GlassButton type="submit" size="lg" material="tinted" tempo="quick" className="bg-french text-ivory">
            {waiting ? 'Finding your invitation…' : 'Find my invitation'}
          </GlassButton>
          <p className="px-1 text-sm text-ink-soft">
            It’s printed on your invitation, under the QR code. Can’t find it? {wedding.rsvp.help}
          </p>
        </div>
        <p className="sr-only" aria-live="polite">
          {waiting ? 'Finding your invitation…' : ''}
        </p>
      </form>

      {demo && (
        <aside className="enter mt-10 rounded-3xl border border-dashed border-french/30 p-4 [--i:5]" aria-label="Preview mode">
          <p className="text-sm font-medium text-ink">Preview mode</p>
          <p className="mt-1 text-sm text-ink-soft">No database is connected yet: replies are kept on this device only. Try a sample invitation:</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {DEMO_PARTIES.map((p) => (
              <button
                key={p.code}
                type="button"
                onClick={() => {
                  setCode(p.code)
                  void find(p.code)
                }}
                className="min-h-11 cursor-pointer rounded-full bg-linen px-3.5 font-mono text-sm tracking-wider text-ink transition-transform active:scale-95"
              >
                {p.code}
              </button>
            ))}
          </div>
        </aside>
      )}
    </div>
  )
}
