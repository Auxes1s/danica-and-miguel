import { Field } from '@ui-sdk/react/field'
import { useEffect, useRef, useState, type CSSProperties } from 'react'

import { GlassButton, GlassCard, GlassTabs } from '@/components/liquid-glass'
import { GlassInput, GlassInputError } from '@/components/liquid-glass/glass-input'
import { FairyLights } from '@/components/site/fairy-lights'
import { Glow } from '@/components/site/glow'
import { Letters } from '@/components/site/letters'
import { Sprig } from '@/components/site/sprig'
import { useMounted } from '@/components/site/use-mounted'
import { wedding, type WordPrompt } from '@/content/wedding'
import { MAX_CHARS, WordsError, myWords, normalizeWord, rememberMyWord, wordProblem, wordsBackend, type WordCount } from '@/lib/words'

import { Heading } from './heading'

/** How many words the cloud shows: enough to feel full, few enough to fit its box. */
const MOST = 16

/** A small, stable number from a word, so its colour and slant are the same on every visit. */
function hash(text: string) {
  let h = 2166136261
  for (const ch of text) h = Math.imul(h ^ ch.codePointAt(0)!, 16777619)
  return h >>> 0
}

const COLOURS = ['text-french', 'text-french', 'text-french-deep', 'text-olive', 'text-french', 'text-ink']

/** As guests would write it: a poll's answers as written, curly apostrophes, and the couple's names capitalised. */
function display(text: string, prompt?: WordPrompt) {
  const choice = prompt?.choices?.find((c) => normalizeWord(c) === text)
  if (choice) return choice
  if (prompt?.names) return text.replace(/'/g, '’').replace(/(^|\s)(\p{L})/gu, (_, a: string, b: string) => a + b.toUpperCase())
  const names = [wedding.couple.first, wedding.couple.second]
  return text
    .replace(/'/g, '’')
    .split(' ')
    .map((w) => names.find((n) => n.toLowerCase() === w) ?? w)
    .join(' ')
}

/** A spray of warm sparks, out from the middle of a word that has just gone in. */
function Sparks() {
  return (
    <span aria-hidden className="pointer-events-none absolute top-1/2 left-1/2">
      {Array.from({ length: 9 }, (_, i) => {
        const a = (i / 9) * Math.PI * 2 + 0.3
        const r = 38 + (i % 3) * 12
        return (
          <span
            key={i}
            className="spark absolute -top-1.5 -left-1.5 size-3 rounded-full bg-[radial-gradient(circle,#fff4d6_0%,#ffcf7f_45%,rgb(255_184_92/0)_75%)]"
            style={{ '--x': `${Math.cos(a) * r}px`, '--y': `${Math.sin(a) * r}px`, '--d': `${(i % 3) * 40}ms` } as CSSProperties}
          />
        )
      })}
      <span className="absolute -top-12" style={{ transform: 'translateX(-50%)' }}>
        <span className="rise block rounded-full bg-ivory px-2.5 py-1 font-sans text-[13px] font-semibold whitespace-nowrap text-french not-italic shadow-[0_4px_12px_-4px_rgb(22_50_79/0.35)]">
          +1 <span className="text-[#e0707f]">♥</span>
        </span>
      </span>
      {[-26, 24, 2].map((dx, i) => (
        <span key={i} className="rise absolute -top-4 text-[15px] text-[#e0707f] not-italic" style={{ left: `${dx}px`, animationDelay: `${120 + i * 110}ms` }}>
          ♥
        </span>
      ))}
    </span>
  )
}

/**
 * Where words may sit, in px from the middle of the pane's word box: a rounded rectangle
 * (|x/rx|⁶ + |y/ry|⁶ ≤ 1), a little inside the pane so no word touches its rim: sized for the
 * narrowest phone (360 px wide, a 288 px pane), since the layout is the same on every screen.
 */
const AREA = { rx: 134, ry: 112 }
const inArea = (x: number, y: number) => (x / AREA.rx) ** 6 + (y / AREA.ry) ** 6 <= 1

type Spot = { w: WordCount; rank: number; size: number; x: number; y: number }

/**
 * Where each word floats: the most-given first, each set at the first free spot on a spiral
 * out from the middle (wider than tall, and starting at its own angle), so the big words
 * gather in the middle and the small ones scatter round them. Widths are estimated from the
 * letters (Instrument Serif is narrow), so it is the same on the server and in the browser.
 * A word with no room left is left out. `prev` holds where each word was last time: a word
 * stays there while it still fits, so a new answer doesn't reshuffle the whole cloud.
 */
function scatter(words: WordCount[], big: number, mine: string | undefined, prev: Map<string, { x: number; y: number }>): Spot[] {
  const sorted = [...words].sort((a, b) => b.count - a.count || a.text.localeCompare(b.text))
  // The most-given, and always your own word, however few gave it.
  const top = sorted.filter((w, i) => i < MOST - (mine && sorted.findIndex((m) => m.text === mine) >= MOST ? 1 : 0) || w.text === mine)
  const most = top[0]?.count ?? 1
  const order = top.map((w, rank) => ({ w, rank }))
  const placed: { x: number; y: number; hw: number; hh: number }[] = []
  const spots: Spot[] = []
  // A little air round each word, so neighbours never touch.
  const PAD = 4
  const measure = (w: WordCount) => {
    const size = 0.95 + Math.sqrt(w.count / most) * (big - 0.95)
    const px = size * 16
    // Your own word is a pill: half an em more each side, and a little taller.
    const pill = w.text === mine ? px * 0.6 + 6 : 0
    return { size, hw: (Array.from(w.text).length * px * 0.37) / 2 + pill + PAD, hh: (px * 1.05) / 2 + pill / 3 + 3 }
  }
  const fits = (x: number, y: number, hw: number, hh: number) =>
    inArea(x - hw, y - hh) && inArea(x + hw, y - hh) && inArea(x - hw, y + hh) && inArea(x + hw, y + hh) && !placed.some((p) => Math.abs(p.x - x) < p.hw + hw && Math.abs(p.y - y) < p.hh + hh)
  const put = (w: WordCount, rank: number, size: number, x: number, y: number, hw: number, hh: number) => {
    placed.push({ x, y, hw, hh })
    spots.push({ w, rank, size, x, y })
  }
  const spiral = ({ w, rank }: (typeof order)[number]) => {
    const { size, hw, hh } = measure(w)
    const start = (hash(w.text) % 628) / 100
    for (let t = 0; t < 60; t += 0.05) {
      const x = Math.cos(t + start) * t * 5.2
      const y = Math.sin(t + start) * t * 3.4
      if (fits(x, y, hw, hh)) {
        put(w, rank, size, x, y, hw, hh)
        break
      }
    }
  }
  const settle = (o: (typeof order)[number]) => {
    const was = prev.get(o.w.text)
    const { size, hw, hh } = measure(o.w)
    if (was && fits(was.x, was.y, hw, hh)) put(o.w, o.rank, size, was.x, was.y, hw, hh)
    else return o
  }
  // The most-given word, then your own, find their spots before any other, so neither is ever
  // the one left out. Then every word that still fits where it was, so one word moving can't
  // push the next out of its place; then new spots for the rest.
  const first = order.filter((o) => o.rank === 0 || o.w.text === mine)
  for (const o of first) {
    const left = settle(o)
    if (left) spiral(left)
  }
  order.filter((o) => !first.includes(o)).map(settle).forEach((o) => o && spiral(o))
  prev.clear()
  for (const spot of spots) prev.set(spot.w.text, { x: spot.x, y: spot.y })
  return spots
}

/**
 * The words: the most-given answers, big in the middle, small ones scattered round them, all
 * still (nothing loops, so nothing pulls the eye while you read). The top few sit in a pool of
 * warm light. Every word is a button: tapping one makes it your answer too ("me too").
 */
function Cloud({ prompt, words, mine, fresh, onPick }: { prompt: WordPrompt; words: WordCount[]; mine?: string; fresh?: { text: string; n: number }; onPick: (text: string) => void }) {
  const where = useRef(new Map<string, { x: number; y: number }>())
  const spots = scatter(words, prompt.choices ? 2.6 : 1.9, mine, where.current)
  return (
      <ul aria-label="What guests said" className="absolute inset-0">
      {spots.map(({ w, rank, size, x, y }, i) => {
        const h = hash(w.text)
        const isMine = w.text === mine
        const isFresh = fresh?.text === w.text
        const lit = rank < 3 && w.count > 1
        const place = {
          left: `calc(50% + ${x.toFixed(1)}px)`,
          top: `calc(50% + ${y.toFixed(1)}px)`,
          transform: 'translate(-50%, -50%)',
        }
        return (
          <li key={w.text} className={`absolute ${isMine || isFresh ? 'z-10' : ''}`} style={place}>
            <button
              type="button"
              onClick={() => onPick(w.text)}
              aria-label={`${display(w.text, prompt)}, ${w.count} ${w.count === 1 ? 'guest' : 'guests'}${isMine ? ', your answer' : '. Tap to agree'}`}
              className={`pop relative isolate block rounded-full font-serif leading-none whitespace-nowrap transition-[transform,background-color,color,padding] duration-500 active:scale-90 ${(h >> 3) % 3 === 0 ? 'italic' : ''} ${
                isMine ? 'bg-french px-[0.45em] text-ivory shadow-[0_8px_20px_-8px_rgb(0_114_187/0.7)]' : COLOURS[h % COLOURS.length]
              }`}
              style={{ '--i': i, fontSize: `${size}rem` } as CSSProperties}
            >
              {lit && (
                <span aria-hidden className="absolute -inset-x-[0.5em] -inset-y-[0.4em] -z-10 rounded-full bg-[radial-gradient(closest-side,rgb(255_207_127/0.5),rgb(255_207_127/0))]" />
              )}
              <span key={isFresh ? fresh!.n : 0} className={`inline-block py-1 ${isFresh ? 'cheer' : ''}`}>
                {display(w.text, prompt)}
              </span>
              {isMine && (
                <span aria-hidden className="cheer absolute -top-3 -right-3 grid size-6 place-items-center rounded-full bg-ivory text-[13px] text-[#e0707f] not-italic shadow-[0_2px_6px_rgb(22_50_79/0.25)]">
                  ♥
                </span>
              )}
              {isFresh && <Sparks key={`sparks-${fresh!.n}`} />}
            </button>
          </li>
        )
      })}
      </ul>
  )
}

/**
 * What the glass bends: pools of warm light and pale French Blue, and greenery reaching in
 * from the sides, all still (gradients and inline SVG, which the glass sees). Placed round where
 * the pane and the field sit, so their rims catch them.
 */
function Backdrop() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
      <Glow light="warm" strength={0.7} className="top-[12rem] -left-16 size-60" />
      <Glow light="sky" strength={0.9} className="top-[19rem] -right-20 size-72" />
      <Glow light="warm" strength={0.5} className="top-[30rem] left-[30%] size-52" />
      <Glow light="sage" strength={0.45} className="bottom-6 -left-12 size-56" />
      <Glow light="sky" strength={0.6} className="-right-10 bottom-0 size-48" />
      <Sprig className="top-[22rem] -left-8 h-32 w-28" />
      <Sprig flip className="top-[27rem] -right-7 h-36 w-32" />
    </div>
  )
}

/**
 * "In a word": a question at a time (tabs), the cloud of what guests answered, and a field to
 * add yours. The questions and the preview's sample answers are in `wedding.words`; the
 * answers live in Supabase once it is connected (lib/words), and on this device until then.
 * The words sit on a still pane of glass of a fixed height, so the glass never moves or
 * resizes, and nothing behind it moves: no scroll reveal and no loops on this section.
 */
export function WordCloud() {
  const { prompts } = wedding.words
  const backend = wordsBackend()
  const mounted = useMounted()
  const [promptId, setPromptId] = useState(prompts[0].id)
  const [clouds, setClouds] = useState<Record<string, WordCount[]>>(() => Object.fromEntries(prompts.map((p) => [p.id, backend.initial(p.id)])))
  const [loaded, setLoaded] = useState(backend.kind === 'demo')
  const [mine, setMine] = useState<Record<string, string>>({})
  const [fresh, setFresh] = useState<{ prompt: string; text: string; n: number }>()
  const [draft, setDraft] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [said, setSaid] = useState('')

  const prompt = prompts.find((p) => p.id === promptId) ?? prompts[0]

  useEffect(() => {
    setMine(myWords())
    Promise.all(prompts.map(async (p) => [p.id, await backend.list(p.id)] as const))
      .then((all) => setClouds(Object.fromEntries(all)))
      .catch(() => {})
      .finally(() => setLoaded(true))
  }, [backend, prompts])

  const add = async (raw: string) => {
    if (busy) return
    const problem = wordProblem(prompt, raw)
    if (problem) {
      setError(problem)
      return
    }
    const text = normalizeWord(raw)
    setBusy(true)
    setError('')
    try {
      const words = await backend.submit(prompt.id, text)
      setClouds((c) => ({ ...c, [prompt.id]: words }))
      rememberMyWord(prompt.id, text)
      setMine((m) => ({ ...m, [prompt.id]: text }))
      setFresh({ prompt: prompt.id, text, n: Date.now() })
      setDraft('')
      setSaid(text)
    } catch (e) {
      setError(e instanceof WordsError ? e.message : 'Something went wrong. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  const words = clouds[prompt.id] ?? []
  const total = words.reduce((n, w) => n + w.count, 0)
  const myAnswer = mounted ? mine[prompt.id] : undefined

  return (
    <section
      aria-labelledby="in-a-word"
      className="relative isolate mx-4 mt-20 overflow-clip rounded-[2rem] bg-[linear-gradient(180deg,#e4eff9_0%,#f3f6f4_46%,#f2ece0_100%)] px-5 pt-20 pb-7"
    >
      <Backdrop />
      <FairyLights className="top-0 -left-4 h-20 w-[calc(100%+2rem)]" sag={0.5} count={11} leaves={{ light: '#9aab8a', deep: '#5d6f45' }} />
      <Heading id="in-a-word" eyebrow="Over to you">
        Say it in a <em className="text-ink">word</em>
      </Heading>

      <div className="mt-6 flex justify-center">
        <GlassTabs
          aria-label="Question"
          size="md"
          value={promptId}
          onValueChange={(v) => {
            setPromptId(v)
            setError('')
            setSaid('')
          }}
          options={prompts.map((p) => ({ value: p.id, label: p.tab }))}
          highlightClassName="bg-white"
          className="!bg-ivory/90"
        />
      </div>

      <p key={prompt.id} className="mt-5 min-h-[1.2em] text-center font-serif text-[1.6rem] leading-[1.15] text-ink italic">
        <Letters text={prompt.ask} step={22} />
      </p>

      {/* The pane: one still sheet of frosted glass over the light and greenery behind it. Its
          size never changes and nothing moves behind it, so it draws once and rests. */}
      <GlassCard blur={5} tint={0.55} className="relative mt-4 h-[17.5rem] rounded-[1.75rem]">
        <div key={`cloud-${prompt.id}`} className="absolute inset-x-0 top-0 bottom-8">
          {loaded && !words.length && <p className="enter absolute inset-0 flex items-center justify-center font-serif text-2xl text-ink-soft italic">Be the first to light it up</p>}
          <Cloud prompt={prompt} words={words} mine={myAnswer} fresh={fresh?.prompt === prompt.id ? fresh : undefined} onPick={(t) => t !== myAnswer && void add(t)} />
        </div>
        <p className="absolute inset-x-4 bottom-3 truncate text-center text-[13px] text-ink-soft" aria-live="polite">
          {error && prompt.choices ? (
            error
          ) : said ? (
            <span key={said} className="enter">
              Thank you! <span className="font-serif text-[15px] text-french italic">{display(said, prompt)}</span> is in the lights ✨
            </span>
          ) : total ? (
            `${total} ${total === 1 ? 'answer' : 'answers'} so far · tap a word to agree`
          ) : (
            ' '
          )}
        </p>
      </GlassCard>

      {prompt.choices ? (
        <div className="mt-5 flex gap-2" role="group" aria-label="Your answer">
          {prompt.choices.map((c) => {
            const on = myAnswer === normalizeWord(c)
            return (
              <GlassButton
                key={c}
                size="md"
                material="tinted"
                disabled={busy}
                aria-pressed={on}
                onClick={() => !on && void add(c)}
                className={`min-w-0 flex-auto !px-3 text-[15px] ${on ? 'bg-french text-ivory' : 'bg-white text-french'}`}
              >
                {c}
              </GlassButton>
            )
          })}
        </div>
      ) : (
        <form
          className="mt-4 flex items-start gap-2"
          onSubmit={(event) => {
            event.preventDefault()
            void add(draft)
          }}
        >
          <Field name="word" invalid={!!error} className="relative min-w-0 flex-1">
            <GlassInput
              size="lg"
              tint={0.6}
              aria-label={prompt.ask}
              autoComplete="off"
              autoCorrect="on"
              enterKeyHint="send"
              maxLength={MAX_CHARS + 4}
              placeholder={prompt.placeholder}
              clearLabel="Clear"
              value={draft}
              onValueChange={(next) => {
                setDraft(next)
                if (error) setError('')
              }}
              className="w-full"
            />
            <div className="absolute inset-x-0 top-full mt-2">
              {error && (
                <GlassInputError match hideAfter={2600} onShownChange={(shown) => !shown && setError('')}>
                  {error}
                </GlassInputError>
              )}
            </div>
          </Field>
          <GlassButton type="submit" size="lg" material="tinted" disabled={busy} className="shrink-0 bg-french text-ivory">
            Add
          </GlassButton>
        </form>
      )}

      {backend.kind === 'demo' && (
        <p className="mt-8 text-center text-xs leading-relaxed text-ink-soft/90">
          Preview: these answers are samples, and yours stays on this phone until the guest list goes live.
        </p>
      )}
    </section>
  )
}
