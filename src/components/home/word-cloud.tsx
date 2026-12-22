import { Field } from '@ui-sdk/react/field'
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react'

import { GlassButton, GlassTabs } from '@/components/liquid-glass'
import { GlassInput, GlassInputError } from '@/components/liquid-glass/glass-input'
import { followGlass } from '@/components/liquid-glass/glass-layer'
import { Garland } from '@/components/site/fairy-lights'
import { Letters } from '@/components/site/letters'
import { Sparks as SparkSpray } from '@/components/site/sparks'
import { useMounted } from '@/components/site/use-mounted'
import { WRAP_MESSAGE } from '@/components/site/wrap-message'
import { wedding, type WordPrompt } from '@/content/wedding'
import { MAX_CHARS, WordsError, myWords, normalizeWord, rememberMyWord, wordProblem, wordsBackend, type WordCount } from '@/lib/words'

import { Heading } from './heading'

/** Every word is a button, so each keeps this much room for a finger (px), whatever its size. */
const TAP = 44

/** How many words the cloud shows at most: enough to feel full, few enough to read. */
const MOST = 22

/**
 * Three question tabs fit a phone's width in one row; a fourth does not. More than three sit in
 * rows of two instead, each tab half the block's width, and the block takes the corner the glass
 * kit gives its stacked tabs (a tab's half-height plus the padding).
 */
const TAB_ROWS = '!grid w-[15rem] grid-cols-2 rounded-[24px]'

/** A small, stable number from a word, so its colour and slant are the same on every visit. */
function hash(text: string) {
  let h = 2166136261
  for (const ch of text) h = Math.imul(h ^ ch.codePointAt(0)!, 16777619)
  return h >>> 0
}

const COLOURS = ['text-french', 'text-french', 'text-french-deep', 'text-olive', 'text-french', 'text-ink']
const CHOICE_COLOURS = ['text-french', 'text-ink', 'text-olive']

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
      <SparkSpray />
      <span className="absolute -top-12" style={{ transform: 'translateX(-50%)' }}>
        <span className="rise block rounded-full bg-ivory px-2.5 py-1 font-sans text-[13px] font-semibold whitespace-nowrap text-french not-italic shadow-[0_4px_12px_-4px_rgb(22_50_79/0.35)]">
          +1 <span className="text-gold">♥</span>
        </span>
      </span>
      {[-26, 24, 2].map((dx, i) => (
        <span key={i} className="rise absolute -top-4 text-[15px] text-gold not-italic" style={{ left: `${dx}px`, animationDelay: `${120 + i * 110}ms` }}>
          ♥
        </span>
      ))}
    </span>
  )
}

/** The cloud once `text` is this device's answer: the answer it replaces (`was`) loses a vote, the new one gains one. */
function withAnswer(words: WordCount[], text: string, was?: string) {
  const next = words.flatMap((w) => (w.text !== was ? [w] : w.count > 1 ? [{ ...w, count: w.count - 1 }] : []))
  return next.some((w) => w.text === text) ? next.map((w) => (w.text === text ? { ...w, count: w.count + 1 } : w)) : [...next, { text, count: 1 }]
}

type Spot = { w: WordCount; rank: number; px: number; italic: boolean; x: number; y: number }

/** Measures a word as the browser will set it, in Instrument Serif (only once the font is in). */
let pen: CanvasRenderingContext2D | null = null
function widthOf(text: string, px: number, italic: boolean) {
  pen ??= document.createElement('canvas').getContext('2d')
  if (!pen) return text.length * px * 0.4
  pen.font = `${italic ? 'italic ' : ''}${px}px "Instrument Serif"`
  return pen.measureText(text).width
}

/**
 * The cloud's layout, as Wordle and d3-cloud do it: the most-given word in the middle, then each
 * word in turn at the first free spot on a spiral out from it, so the words pack tightly into an
 * oval the width of the box (no frame: the words are the cloud). Sizes follow the counts on a
 * steep scale, so the favourites clearly lead. Widths are measured from the real font, so this
 * runs only in the browser. A word that finds no room is tried a little smaller, then left out.
 * `prev` holds where each word was last time: a word stays there while it still fits, so a new
 * answer moves only its neighbours.
 */
function scatter(words: WordCount[], prompt: WordPrompt, mine: string | undefined, width: number, height: number, prev: Map<string, { x: number; y: number }>): Spot[] {
  const sorted = [...words].sort((a, b) => b.count - a.count || a.text.localeCompare(b.text))
  // The most-given, and always your own word, however few gave it.
  const top = sorted.filter((w, i) => i < MOST - (mine && sorted.findIndex((m) => m.text === mine) >= MOST ? 1 : 0) || w.text === mine)
  const most = top[0]?.count ?? 1
  // Sizes follow the guest's text size, and the room: a little larger on a wide window.
  const zoom = parseFloat(getComputedStyle(document.documentElement).fontSize) / 16
  const unit = zoom * Math.min(1.6, Math.max(1, Math.sqrt((width * height) / 100_000)))
  const [small, big] = (prompt.choices ? [26, 52] : [15, 40]).map((px) => px * unit)
  const reach = (TAP / 2) * zoom
  const rx = width / 2 - 2
  const ry = height / 2 - 2
  // Fuller than an oval at its corners, so the taps have room.
  const inOval = (x: number, y: number) => Math.abs(x / rx) ** 3 + Math.abs(y / ry) ** 3 <= 1
  const placed: { x: number; y: number; hw: number; hh: number }[] = []
  const spots: Spot[] = []

  const box = (w: WordCount, px: number, italic: boolean) => {
    const label = display(w.text, prompt)
    // Your own word is a pill: padding each side and a little taller.
    const pill = w.text === mine ? px * 0.45 : 0
    return { hw: Math.max(reach, widthOf(label, px, italic) / 2 + pill + Math.max(2, px * 0.08)), hh: Math.max(reach, px * 0.5 + pill * 0.4 + 1) }
  }
  const fits = (x: number, y: number, hw: number, hh: number) =>
    inOval(x - hw, y - hh) && inOval(x + hw, y - hh) && inOval(x - hw, y + hh) && inOval(x + hw, y + hh) && !placed.some((p) => Math.abs(p.x - x) < p.hw + hw && Math.abs(p.y - y) < p.hh + hh)
  const put = (w: WordCount, rank: number, px: number, italic: boolean, x: number, y: number, hw: number, hh: number) => {
    placed.push({ x, y, hw, hh })
    spots.push({ w, rank, px, italic, x, y })
  }
  const sizeOf = (w: WordCount) => small + (big - small) * (w.count / most) ** 0.8
  const italicOf = (w: WordCount) => (hash(w.text) >> 3) % 3 === 0

  /** At its old spot, if it still fits there. */
  const stay = (w: WordCount, rank: number) => {
    const was = prev.get(w.text)
    const px = sizeOf(w)
    const { hw, hh } = box(w, px, italicOf(w))
    if (!was || !fits(was.x, was.y, hw, hh)) return false
    put(w, rank, px, italicOf(w), was.x, was.y, hw, hh)
    return true
  }
  /** At the first free spot on a spiral from the middle, as wide as the oval; smaller if need be. */
  const spiral = (w: WordCount, rank: number) => {
    const italic = italicOf(w)
    const start = (hash(w.text) % 628) / 100
    // Words are wide and short, so the spiral runs about twice as wide as it is tall: the cloud
    // spreads sideways, as a cloud does, rather than stacking into a column.
    const stretch = Math.max(2, rx / ry)
    for (const shrink of [1, 0.85, 0.72]) {
      const px = Math.max(small * 0.85, sizeOf(w) * shrink)
      const { hw, hh } = box(w, px, italic)
      for (let t = 0; t < Math.max(90, ry); t += 0.08) {
        const x = Math.cos(t + start) * t * 1.1 * stretch
        const y = Math.sin(t + start) * t * 1.1
        if (fits(x, y, hw, hh)) return put(w, rank, px, italic, x, y, hw, hh)
      }
    }
  }

  // The three most-given words, then your own, before any other, so none is ever left out; then
  // every word that still fits where it was; then new spots for the rest, biggest first.
  const order = top.map((w, rank) => ({ w, rank }))
  const first = order.filter((o) => o.rank < 3 || o.w.text === mine)
  for (const { w, rank } of first) if (!stay(w, rank)) spiral(w, rank)
  const rest = order.filter((o) => !first.includes(o) && !stay(o.w, o.rank))
  for (const { w, rank } of rest) spiral(w, rank)

  prev.clear()
  for (const spot of spots) prev.set(spot.w.text, { x: spot.x, y: spot.y })
  return spots.sort((a, b) => a.rank - b.rank)
}

/**
 * The cloud: the most-given answers big in the middle and the rest packed tight round them, all
 * level so every word reads, and still (nothing loops). The favourites lead in French Blue, in a
 * pool of warm light; the rest in ink, deep blue and green. Every word is a button: tapping one
 * makes it your answer too ("me too"). When a word comes in, its neighbours glide aside once.
 * Laid out after mount, from the box's width and the real font, so it renders only in the browser.
 */
function Cloud({ prompt, words, mine, fresh, onPick }: { prompt: WordPrompt; words: WordCount[]; mine?: string; fresh?: { text: string; n: number }; onPick: (text: string) => void }) {
  const list = useRef<HTMLUListElement>(null)
  const where = useRef(new Map<string, { x: number; y: number }>())
  const [size, setSize] = useState<{ w: number; h: number }>()
  const [fontIn, setFontIn] = useState(false)

  useEffect(() => {
    const el = list.current
    if (!el) return
    const observer = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }))
    observer.observe(el)
    let live = true
    Promise.all([document.fonts.load('40px "Instrument Serif"'), document.fonts.load('italic 40px "Instrument Serif"')])
      .catch(() => {})
      .finally(() => live && setFontIn(true))
    return () => {
      live = false
      observer.disconnect()
    }
  }, [])

  const spots = useMemo(
    () => (size && fontIn ? scatter(words, prompt, mine, size.w, size.h, where.current) : []),
    [words, prompt, mine, size, fontIn],
  )

  return (
    <ul ref={list} aria-label="What guests said" className="absolute inset-0">
      {spots.map(({ w, rank, px, italic, x, y }, i) => {
        const h = hash(w.text)
        const isMine = w.text === mine
        const isFresh = fresh?.text === w.text
        const lit = rank < 3 && w.count > 1
        // The favourites lead in French Blue; a poll's few answers take one colour each.
        const colour = prompt.choices ? CHOICE_COLOURS[rank % CHOICE_COLOURS.length] : rank < 3 ? 'text-french' : COLOURS[h % COLOURS.length]
        return (
          <li
            key={w.text}
            className={`absolute top-1/2 left-1/2 transition-[translate] duration-700 ease-out motion-reduce:transition-none ${isMine || isFresh ? 'z-10' : ''}`}
            style={{ translate: `calc(${x.toFixed(1)}px - 50%) calc(${y.toFixed(1)}px - 50%)` }}
          >
            <button
              type="button"
              onClick={() => onPick(w.text)}
              aria-label={`${display(w.text, prompt)}, ${w.count} ${w.count === 1 ? 'guest' : 'guests'}${isMine ? ', your answer' : '. Tap to agree'}`}
              className={`pop relative isolate grid min-h-11 min-w-11 cursor-pointer place-items-center rounded-full font-serif leading-none whitespace-nowrap transition-[transform,color] duration-500 active:scale-90 ${italic ? 'italic' : ''} ${
                isMine ? 'text-ivory' : colour
              }`}
              style={{ '--i': i, fontSize: `${px.toFixed(1)}px` } as CSSProperties}
            >
              {lit && !isMine && (
                <span aria-hidden className="absolute -inset-x-[0.4em] top-1/2 -z-10 h-[1.7em] -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,rgb(255_207_127/0.45),rgb(255_207_127/0))]" />
              )}
              <span
                key={isFresh ? fresh!.n : 0}
                className={`relative inline-block ${isFresh ? 'cheer' : ''} ${isMine ? 'rounded-full bg-french px-[0.4em] py-[0.12em] shadow-[0_8px_20px_-8px_rgb(0_114_187/0.7)]' : ''}`}
              >
                {display(w.text, prompt)}
                {isMine && (
                <span aria-hidden className="cheer absolute -top-2.5 -right-2.5 grid size-5 place-items-center rounded-full bg-ivory text-[11px] text-gold not-italic shadow-[0_2px_6px_rgb(22_50_79/0.25)]">
                    ♥
                  </span>
                )}
              </span>
              {isFresh && <Sparks key={`sparks-${fresh!.n}`} />}
            </button>
          </li>
        )
      })}
    </ul>
  )
}


/**
 * "In a word": a question at a time (tabs), the cloud of what guests answered, and a field to
 * add yours. The questions and the preview's sample answers are in `wedding.words`; the
 * answers live in Supabase once it is connected (lib/words), and on this device until then.
 * The cloud has no frame: the words are its shape. Its box has a fixed height, so the glass
 * below it never moves, and nothing behind the glass moves: no scroll reveal and no loops here.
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
  /** Whether the field's message is showing. */
  const [message, setMessage] = useState(false)
  // A wrong answer shakes the field's row (a transform), the Add button's glass with it: the
  // glass is told it moves.
  const row = useRef<HTMLFormElement>(null)
  useLayoutEffect(() => {
    if (error && row.current) followGlass(row.current)
  }, [error])

  const prompt = prompts.find((p) => p.id === promptId) ?? prompts[0]

  useEffect(() => {
    setMine(myWords())
    Promise.all(prompts.map(async (p) => [p.id, await backend.list(p.id)] as const))
      .then((all) => setClouds(Object.fromEntries(all)))
      .catch(() => {})
      .finally(() => setLoaded(true))
  }, [backend, prompts])

  // The word is yours at once (the pill, its heart, the cheer and the thank-you), while it is
  // saved; the server's cloud takes this one's place when it answers, and if the word can't go
  // in, everything goes back as it was and the message says why.
  const add = async (raw: string) => {
    if (busy) return
    const problem = wordProblem(prompt, raw)
    if (problem) {
      setError(problem)
      return
    }
    const text = normalizeWord(raw)
    const id = prompt.id
    const was = { cloud: clouds[id] ?? [], mine: mine[id], draft }
    setBusy(true)
    setError('')
    setClouds((c) => ({ ...c, [id]: withAnswer(c[id] ?? [], text, was.mine) }))
    setMine((m) => ({ ...m, [id]: text }))
    setFresh({ prompt: id, text, n: Date.now() })
    setDraft('')
    setSaid(text)
    try {
      const words = await backend.submit(id, text)
      setClouds((c) => ({ ...c, [id]: words }))
      rememberMyWord(id, text)
    } catch (e) {
      setClouds((c) => ({ ...c, [id]: was.cloud }))
      setMine((m) => {
        const back = { ...m }
        if (was.mine) back[id] = was.mine
        else delete back[id]
        return back
      })
      setFresh(undefined)
      setSaid('')
      setDraft(was.draft)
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
      // Without the preview's note under the form, its room stays: the field's message shows
      // there, inside the card (it would be clipped by the card's edge otherwise).
      className={`panel relative isolate mt-20 overflow-clip rounded-[2rem] bg-linen px-5 pt-20 md:mt-28 md:grid md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] md:grid-rows-[auto_auto_auto_auto_auto_1fr] md:gap-x-8 md:px-10 md:pt-24 lg:gap-x-16 lg:px-16 lg:pt-28 ${backend.kind === 'demo' ? 'pb-7 md:pb-10' : 'pb-[4.5rem]'}`}
    >
      <Garland more={['hidden md:block']} vine="left" className="top-0 -left-4 h-20 w-[calc(100%+2rem)]" sag={0.5} count={11} />
      <Heading id="in-a-word" eyebrow="Over to you" className="md:text-left">
        Say it in a <em className="text-ink">word</em>
      </Heading>

      <div className="mt-6 flex justify-center md:justify-start">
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
          className={`tap-tabs !bg-ivory/90 ${prompts.length > 3 ? TAB_ROWS : ''}`}
        />
      </div>

      <p key={prompt.id} className="mt-5 min-h-[1.15em] text-center font-serif text-[1.6rem] md:text-left lg:text-[2rem] leading-[1.15] text-ink italic">
        <Letters text={prompt.ask} step={22} />
      </p>

      <p className="mt-2 truncate text-center text-[0.8125rem] text-ink-soft md:text-left" aria-live="polite">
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

      <div key={`cloud-${prompt.id}`} className="relative mt-3 h-[19rem] md:col-start-2 md:row-span-6 md:row-start-1 md:mt-0 md:h-auto md:min-h-[22rem]">
        {loaded && !words.length && <p className="enter absolute inset-0 flex items-center justify-center font-serif text-2xl text-ink-soft italic">Be the first to light it up</p>}
        <Cloud prompt={prompt} words={words} mine={myAnswer} fresh={fresh?.prompt === prompt.id ? fresh : undefined} onPick={(t) => t !== myAnswer && void add(t)} />
      </div>

      {prompt.choices ? (
        <div className="mt-5 flex gap-2" role="group" aria-label="Your answer">
          {prompt.choices.map((c) => {
            const on = myAnswer === normalizeWord(c)
            return (
              <GlassButton
                key={c}
                size="md"
                material="tinted"
                aria-pressed={on}
                onClick={() => !on && void add(c)}
                className={`h-11! min-w-0 flex-auto !px-3 text-[15px] ${on ? 'bg-french text-ivory' : 'bg-white text-french'}`}
              >
                {c}
              </GlassButton>
            )
          })}
        </div>
      ) : (
        <form
          ref={row}
          className="mt-5"
          onSubmit={(event) => {
            event.preventDefault()
            void add(draft)
          }}
        >
          {/* The Field is the whole row, so the message under it is centred on the row and has
              its width to wrap in (the row shakes together). */}
          <Field name="word" invalid={!!error} className="relative flex items-start gap-2">
            <div className="min-w-0 flex-1">
              {/* Tinted white, like the answer buttons: the panel is flat linen, and clear glass
                  with nothing to bend reads as a grey pill. */}
              <GlassInput
                size="lg"
                material="tinted"
                aria-label={prompt.ask}
                autoComplete="off"
                autoCorrect="on"
                autoCapitalize={prompt.names ? 'words' : undefined}
                enterKeyHint="send"
                maxLength={MAX_CHARS + 4}
                placeholder={prompt.placeholder}
                clearLabel="Clear"
                value={draft}
                onValueChange={(next) => {
                  setDraft(next)
                  if (error) setError('')
                }}
                className="w-full bg-white"
              />
            </div>
            <GlassButton type="submit" size="lg" material="tinted" disabled={busy} className="shrink-0 bg-french text-ivory">
              Add
            </GlassButton>
            <div className="absolute inset-x-0 top-full mt-2">
              {error && (
                <GlassInputError
                  match
                  hideAfter={2600}
                  onShownChange={(shown) => {
                    setMessage(shown)
                    if (!shown) setError('')
                  }}
                  className={WRAP_MESSAGE}
                >
                  {error}
                </GlassInputError>
              )}
            </div>
          </Field>
        </form>
      )}

      {/* The message floats over this note, which steps aside while it shows. */}
      {backend.kind === 'demo' && (
        <p className={`mt-8 text-center text-xs leading-relaxed text-ink-soft md:text-left transition-opacity duration-200 ${message ? 'opacity-0' : ''}`}>
          Preview: these answers are samples, and yours stays on this phone until the guest list goes live.
        </p>
      )}
    </section>
  )
}
