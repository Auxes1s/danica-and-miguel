import { Key01Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { Field, FieldLabel } from '@ui-sdk/react/field'
import { useState } from 'react'

import { GlassButton } from '@/components/liquid-glass'
import { GlassInput, GlassInputError } from '@/components/liquid-glass/glass-input'
import { wedding } from '@/content/wedding'
import { formatLongDate } from '@/lib/format'
import { DEMO_PARTIES } from '@/lib/rsvp/demo'
import { rsvpBackend, rsvpClosed } from '@/lib/rsvp'

/**
 * The way in: the code printed on the invitation. A QR code on the card can carry it in the
 * link (…/rsvp?code=…), and then the guest never sees this screen.
 *
 * `onFind` resolves with an error to show, or null once the invitation opened.
 */
export function FindInvitation({ onFind, initialError }: { onFind: (code: string) => Promise<string | null>; initialError?: string }) {
  const [code, setCode] = useState('')
  const [error, setError] = useState(initialError ?? '')
  const [busy, setBusy] = useState(false)
  const demo = rsvpBackend().kind === 'demo'

  const find = async (value: string) => {
    if (busy) return
    setBusy(true)
    setError('')
    const problem = await onFind(value)
    setBusy(false)
    if (problem) setError(problem)
  }

  if (rsvpClosed()) {
    return (
      <div className="enter mt-8 rounded-3xl bg-night-2/80 p-5">
        <p className="font-serif text-2xl text-ivory">Replies have closed</p>
        <p className="mt-2 text-ivory-soft">The deadline was {formatLongDate(wedding.rsvp.deadline)}. If something has changed, get in touch: {wedding.rsvp.help}</p>
      </div>
    )
  }

  return (
    <>
      <form
        className="enter mt-10 flex flex-col gap-4 [--i:3]"
        onSubmit={(event) => {
          event.preventDefault()
          void find(code)
        }}
      >
        {/* Relative: the label and the message are placed off the Field, which is what shakes. */}
        <Field name="code" invalid={!!error} className="relative">
          <FieldLabel className="mb-2 block px-1 text-sm font-medium text-ivory">Your invitation code</FieldLabel>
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
            value={code}
            onValueChange={(next) => {
              setCode(next)
              if (error) setError('')
            }}
            className="w-full"
            inputClassName="tracking-[0.2em] uppercase placeholder:tracking-normal placeholder:normal-case"
          />
          <div className="absolute inset-x-0 top-full mt-2">
            <GlassInputError match="valueMissing">Enter the code from your invitation.</GlassInputError>
            {error && (
              <GlassInputError match hideAfter={0}>
                {error}
              </GlassInputError>
            )}
          </div>
        </Field>
        <GlassButton type="submit" size="lg" material="tinted" className="mt-12 bg-champagne text-night">
          {busy ? 'Finding your invitation…' : 'Find my invitation'}
        </GlassButton>
        <p className="px-1 text-sm text-ivory-soft">
          It’s printed on your invitation, under the QR code. Can’t find it? {wedding.rsvp.help}
        </p>
      </form>

      {demo && (
        <aside className="enter mt-10 rounded-3xl border border-dashed border-champagne/30 p-4 [--i:5]" aria-label="Preview mode">
          <p className="text-sm font-medium text-ivory">Preview mode</p>
          <p className="mt-1 text-sm text-ivory-soft">No database is connected yet: replies are kept on this device only. Try a sample invitation:</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {DEMO_PARTIES.map((p) => (
              <button
                key={p.code}
                type="button"
                onClick={() => {
                  setCode(p.code)
                  void find(p.code)
                }}
                className="rounded-full bg-night-2 px-3 py-2 font-mono text-sm tracking-wider text-ivory transition-transform active:scale-95"
              >
                {p.code}
              </button>
            ))}
          </div>
        </aside>
      )}
    </>
  )
}
