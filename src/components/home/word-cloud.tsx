import { Field } from '@ui-sdk/react/field'
import { useEffect, useState, type CSSProperties } from 'react'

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
      <span className="rise absolute -top-7 -left-2 font-serif text-xl text-[#e8838f]">♥</span>
    </span>
  )
}

/**
 * The cloud: the most-given answers, biggest in the middle and smaller towards the edges, each
 * drifting gently on its own. The top few glow like the fairy lights. Every word is a button:
 * tapping one makes it your answer too ("me too").
 */
function Cloud({ prompt, words, mine, fresh, onPick }: { prompt: WordPrompt; words: WordCount[]; mine?: string; fresh?: { text: string; n: number }; onPick: (text: string) => void }) {
  const top = [...words].sort((a, b) => b.count - a.count || a.text.localeCompare(b.text)).slice(0, MOST)
  const most = top[0]?.count ?? 1
  // Biggest in the middle: alternate each next word to the end and the start of the line.
  const order: { w: WordCount; rank: number }[] = []
  top.forEach((w, rank) => (rank % 2 ? order.push({ w, rank }) : order.unshift({ w, rank })))
  const big = prompt.choices ? 3.1 : 2.6

  return (
    <ul aria-label="What guests said" className="flex h-[17.5rem] flex-wrap content-center items-center justify-center gap-x-3.5 gap-y-2 px-1">
      {order.map(({ w, rank }, i) => {
        const h = hash(w.text)
        const t = Math.sqrt(w.count / most)
        const size = 1.05 + t * (big - 1.05)
        const isMine = w.text === mine
        const isFresh = fresh?.text === w.text
        const lit = rank < 3 && w.count > 1
        return (
          <li key={w.text} className="bob" style={{ '--t': `${3.2 + (h % 20) / 10}s`, '--d': `-${(h >> 5) % 40 / 10}s`, marginTop: `${((h >> 9) % 7) - 3}px` } as CSSProperties}>
            <button
              type="button"
              onClick={() => onPick(w.text)}
              aria-label={`${display(w.text, prompt)}, ${w.count} ${w.count === 1 ? 'guest' : 'guests'}${isMine ? ', your answer' : '. Tap to agree'}`}
              className={`pop relative isolate block font-serif leading-[1.05] whitespace-nowrap transition-transform active:scale-90 ${COLOURS[h % COLOURS.length]} ${(h >> 3) % 3 === 0 ? 'italic' : ''}`}
              style={{ '--i': i, fontSize: `${size}rem` } as CSSProperties}
            >
              {lit && (
                <span
                  aria-hidden
                  className="twinkle absolute -inset-x-[0.5em] -inset-y-[0.35em] -z-10 rounded-full bg-[radial-gradient(closest-side,rgb(255_207_127/0.55),rgb(255_207_127/0))]"
                  style={{ '--t': `${2.4 + (h % 10) / 10}s`, '--d': `-${(h >> 4) % 30 / 10}s` } as CSSProperties}
                />
              )}
              <span key={isFresh ? fresh!.n : 0} className={`inline-block ${isFresh ? 'cheer' : ''}`}>
                {display(w.text, prompt)}
              </span>
              {isMine && <span aria-hidden className="absolute inset-x-[0.15em] -bottom-0.5 h-[2px] rounded-full bg-[repeating-linear-gradient(90deg,#9aab8a_0_4px,transparent_4px_7px)]" />}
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
