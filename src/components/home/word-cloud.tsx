import { Field } from '@ui-sdk/react/field'
import { useEffect, useRef, useState, type CSSProperties } from 'react'

import { GlassButton, GlassTabs } from '@/components/liquid-glass'
import { GlassInput, GlassInputError } from '@/components/liquid-glass/glass-input'
import { FairyLights } from '@/components/site/fairy-lights'
import { Letters } from '@/components/site/letters'
import { useMounted } from '@/components/site/use-mounted'
import { wedding, type WordPrompt } from '@/content/wedding'
import { MAX_CHARS, WordsError, myWords, normalizeWord, rememberMyWord, wordProblem, wordsBackend, type WordCount } from '@/lib/words'

import { Heading } from './heading'

/** How many words the cloud shows: enough to feel full, few enough to fit its box. */
const MOST = 18

/** A small, stable number from a word, so its colour, tilt and drift are the same on every visit. */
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
 * Where words may float, in px from the cloud's middle: a rounded square stretched tall
 * (|x/rx|⁴ + |y/ry|⁴ ≤ 1), so they gather in a cloud's shape. The drawn cloud (Puffs) is a
 * little bigger all round.
 */
const AREA = { rx: 140, ry: 160 }
const inArea = (x: number, y: number) => (x / AREA.rx) ** 4 + (y / AREA.ry) ** 4 <= 1

/**
 * The cloud itself, behind the words: a soft white body with puffs round its edge (a big
 * crown on top and a soft flat base, like a real one), a pale French Blue underside, and a few warm specks of light about it.
 * Inline SVG, gently rising and falling as one.
 */
function Puffs() {
  // Hand-placed puffs (x, y, radius) on a rounded body with a soft flat base, as a cloud
  // has: a big crown on top, smaller down the sides. They cover the corners of the words' area.
  const puffs = [
    [-88, -140, 52], [5, -166, 58], [95, -138, 50],
    [-136, -62, 42], [138, -70, 40],
    [-142, 30, 35], [143, 22, 35],
  ]
  const shape = (
    <>
      <ellipse cy="-10" rx="150" ry="150" />
      <rect x="-170" y="38" width="340" height="140" rx="64" />
      {puffs.map(([x, y, r], i) => (
        <circle key={i} cx={x} cy={y} r={r} />
      ))}
    </>
  )
  const specks = [
    [-168, -150, 2.6],
    [162, -120, 2],
    [-176, 60, 1.8],
    [170, 110, 2.4],
    [-120, 205, 1.6],
    [128, -196, 1.8],
  ]
  return (
    <div aria-hidden className="drift pointer-events-none absolute top-1/2 left-1/2 -z-10 size-0" style={{ '--ax': '0px', '--ay': '4px', '--t': '9s' } as CSSProperties}>
      <svg viewBox="-190 -215 380 430" className="absolute -top-[215px] -left-[190px] h-[430px] w-[380px] overflow-visible">
        <defs>
          <radialGradient id="speck">
            <stop offset="0%" stopColor="#fff4d6" />
            <stop offset="45%" stopColor="#ffcf7f" stopOpacity="0.8" />
            <stop offset="100%" stopColor="#ffb85c" stopOpacity="0" />
          </radialGradient>
        </defs>
        <g fill="#d3e5f5" transform="translate(0 10)">{shape}</g>
        <g fill="#ffffff">{shape}</g>
        {specks.map(([x, y, r], i) => (
          <circle key={i} className="twinkle" cx={x} cy={y} r={r * 3.2} fill="url(#speck)" style={{ '--d': `-${i * 0.7}s`, '--t': `${2.2 + (i % 3) * 0.5}s` } as CSSProperties} />
        ))}
      </svg>
    </div>
  )
}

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
  const top = [...words].sort((a, b) => b.count - a.count || a.text.localeCompare(b.text)).slice(0, MOST)
  const most = top[0]?.count ?? 1
  // Your own word goes first, so it is never the one left out.
  const order = top.map((w, rank) => ({ w, rank })).sort((a, b) => Number(b.w.text === mine) - Number(a.w.text === mine))
  const placed: { x: number; y: number; hw: number; hh: number }[] = []
  const spots: Spot[] = []
  // Room for each word's drift, so neighbours never touch as they move.
  const PAD = 5
  const measure = (w: WordCount) => {
    const size = 0.95 + Math.sqrt(w.count / most) * (big - 0.95)
    const px = size * 16
    // Your own word is a pill: half an em more each side, and a little taller.
    const pill = w.text === mine ? px * 0.5 : 0
    return { size, hw: (Array.from(w.text).length * px * 0.37) / 2 + pill + PAD, hh: (px * 1.05) / 2 + pill / 3 + 3 }
  }
  const fits = (x: number, y: number, hw: number, hh: number) =>
    inArea(x - hw, y - hh) && inArea(x + hw, y - hh) && inArea(x - hw, y + hh) && inArea(x + hw, y + hh) && !placed.some((p) => Math.abs(p.x - x) < p.hw + hw && Math.abs(p.y - y) < p.hh + hh)
  const put = (w: WordCount, rank: number, size: number, x: number, y: number, hw: number, hh: number) => {
    placed.push({ x, y, hw, hh })
    spots.push({ w, rank, size, x, y })
  }
  // First every word that still fits where it was, so one word moving can't push the next out
  // of its place; then new spots for the rest.
  const rest: typeof order = []
  for (const o of order) {
    const was = prev.get(o.w.text)
    const { size, hw, hh } = measure(o.w)
    if (was && fits(was.x, was.y, hw, hh)) put(o.w, o.rank, size, was.x, was.y, hw, hh)
    else rest.push(o)
  }
  for (const { w, rank } of rest) {
    const { size, hw, hh } = measure(w)
    const start = (hash(w.text) % 628) / 100
    for (let t = 0; t < 60; t += 0.05) {
      const x = Math.cos(t + start) * t * 5.2
      const y = Math.sin(t + start) * t * 3.6
      if (fits(x, y, hw, hh)) {
        put(w, rank, size, x, y, hw, hh)
        break
      }
    }
  }
  prev.clear()
  for (const spot of spots) prev.set(spot.w.text, { x: spot.x, y: spot.y })
  return spots
}

/**
 * The cloud: the most-given answers, big in the middle, small ones scattered round them, every
 * word drifting slowly on its own loop. The top few glow like the fairy lights. Every word is a
 * button: tapping one makes it your answer too ("me too").
 */
function Cloud({ prompt, words, mine, fresh, onPick }: { prompt: WordPrompt; words: WordCount[]; mine?: string; fresh?: { text: string; n: number }; onPick: (text: string) => void }) {
  const where = useRef(new Map<string, { x: number; y: number }>())
  const spots = scatter(words, prompt.choices ? 2.8 : 2, mine, where.current)
  return (
    <div className="relative isolate h-[26rem]">
      <Puffs />
      <ul aria-label="What guests said" className="absolute inset-0">
      {spots.map(({ w, rank, size, x, y }, i) => {
        const h = hash(w.text)
        const isMine = w.text === mine
        const isFresh = fresh?.text === w.text
        const lit = rank < 3 && w.count > 1
        // Its own loop: how far it wanders (px), how long a loop takes, and where in it it starts.
        const drift = {
          '--ax': `${3 + (h % 3)}px`,
          '--ay': `${2 + ((h >> 2) % 2)}px`,
          '--t': `${6 + ((h >> 4) % 40) / 10}s`,
          '--d': `-${((h >> 8) % 90) / 10}s`,
          left: `calc(50% + ${x.toFixed(1)}px)`,
          top: `calc(50% + ${y.toFixed(1)}px)`,
          transform: 'translate(-50%, -50%)',
        }
        return (
          <li key={w.text} className={`drift absolute ${isMine || isFresh ? 'z-10' : ''}`} style={drift as CSSProperties}>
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
                <span
                  aria-hidden
                  className="twinkle absolute -inset-x-[0.5em] -inset-y-[0.4em] -z-10 rounded-full bg-[radial-gradient(closest-side,rgb(255_207_127/0.55),rgb(255_207_127/0))]"
                  style={{ '--t': `${2.4 + (h % 10) / 10}s`, '--d': `-${((h >> 4) % 30) / 10}s` } as CSSProperties}
                />
              )}
              <span key={isFresh ? fresh!.n : 0} className={`inline-block py-1 ${isFresh ? 'cheer' : ''}`}>
                {display(w.text, prompt)}
              </span>
              {isMine && (
                <span aria-hidden className="cheer absolute -top-2 -right-2 grid size-6 place-items-center rounded-full bg-ivory text-[13px] text-[#e0707f] not-italic shadow-[0_2px_6px_rgb(22_50_79/0.25)]">
                  ♥
                </span>
              )}
              {isFresh && <Sparks key={`sparks-${fresh!.n}`} />}
            </button>
          </li>
        )
      })}
      </ul>
    </div>
  )
}

/**
 * "In a word": a question at a time (tabs), the cloud of what guests answered, and a field to
 * add yours. The questions and the preview's sample answers are in `wedding.words`; the
 * answers live in Supabase once it is connected (lib/words), and on this device until then.
 * The cloud's box has a fixed height, so the glass under it never moves.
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
    <section aria-labelledby="in-a-word" className="relative isolate mx-4 mt-20 overflow-clip rounded-[2rem] bg-linen px-5 pt-20 pb-8">
      <FairyLights className="top-0 -left-4 h-20 w-[calc(100%+2rem)]" sag={0.5} count={11} leaves={{ light: '#9aab8a', deep: '#5d6f45' }} />
      <Heading id="in-a-word" eyebrow="Over to you">
        Say it in a <em className="text-ink">word</em>
      </Heading>

      <div className="mt-7 flex justify-center">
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

      <p key={prompt.id} className="mt-6 min-h-[2.5em] text-center font-serif text-[1.6rem] leading-[1.15] text-ink italic">
        <Letters text={prompt.ask} step={22} />
      </p>

      <div key={`cloud-${prompt.id}`} className="relative mt-2">
        {loaded && !words.length && <p className="enter absolute inset-0 flex items-center justify-center font-serif text-2xl text-ink-soft italic">Be the first to light it up</p>}
        <Cloud prompt={prompt} words={words} mine={myAnswer} fresh={fresh?.prompt === prompt.id ? fresh : undefined} onPick={(t) => t !== myAnswer && void add(t)} />
      </div>

      <p className="mt-1 min-h-5 text-center text-sm text-ink-soft" aria-live="polite">
        {error && prompt.choices ? (
          error
        ) : said ? (
          <span key={said} className="enter inline-block">
            Thank you! <span className="font-serif text-base text-french italic">{display(said, prompt)}</span> is in the lights ✨
          </span>
        ) : total ? (
          `${total} ${total === 1 ? 'answer' : 'answers'} so far · tap a word to agree`
        ) : (
          ' '
        )}
      </p>

      {prompt.choices ? (
        <div className="mt-5 flex flex-wrap justify-center gap-2" role="group" aria-label="Your answer">
          {prompt.choices.map((c) => {
            const on = myAnswer === normalizeWord(c)
            return (
              <button
                key={c}
                type="button"
                disabled={busy}
                aria-pressed={on}
                onClick={() => !on && void add(c)}
                className={`min-h-11 rounded-full px-5 font-serif text-xl transition-[transform,background-color,color] active:scale-95 ${on ? 'bg-french text-ivory' : 'bg-ivory text-french ring-1 ring-french/20'}`}
              >
                {c}
              </button>
            )
          })}
        </div>
      ) : (
        <form
          className="mt-5 flex items-start gap-2"
          onSubmit={(event) => {
            event.preventDefault()
            void add(draft)
          }}
        >
          <Field name="word" invalid={!!error} className="relative min-w-0 flex-1">
            <GlassInput
              size="lg"
              tint={0.5}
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
        <p className="mt-10 rounded-2xl border border-dashed border-french/25 px-4 py-3 text-center text-xs text-ink-soft">
          Preview: the answers here are samples, and yours stays on this phone until the guest list goes live.
        </p>
      )}
    </section>
  )
}
