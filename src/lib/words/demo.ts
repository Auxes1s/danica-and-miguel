import { WordsError, type WordCount, type WordsBackend } from './types'
import { normalizeWord, promptById, wordProblem } from './validate'

/**
 * The preview's backend: the sample answers in `wedding.words` (made up, and the page says so)
 * plus this device's own answers, kept in localStorage. Used until the site is given a
 * Supabase project.
 */
const KEY = 'md:words'
const LATENCY = 450

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

function mine(): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}')
  } catch {
    return {}
  }
}

function seeds(promptId: string): WordCount[] {
  return (promptById(promptId)?.samples ?? []).map(([text, count]) => ({ text: normalizeWord(text), count }))
}

function withMine(promptId: string): WordCount[] {
  const words = seeds(promptId)
  const own = mine()[promptId]
  if (!own) return words
  const hit = words.find((w) => w.text === own)
  if (hit) hit.count += 1
  else words.push({ text: own, count: 1 })
  return words
}

export function demoBackend(): WordsBackend {
  return {
    kind: 'demo',
    initial: seeds,
    async list(promptId) {
      return withMine(promptId)
    },
    async submit(promptId, raw) {
      await wait(LATENCY)
      const prompt = promptById(promptId)
      if (!prompt) throw new WordsError('invalid', 'That question has gone.')
      const problem = wordProblem(prompt, raw)
      if (problem) throw new WordsError('invalid', problem)
      try {
        localStorage.setItem(KEY, JSON.stringify({ ...mine(), [promptId]: normalizeWord(raw) }))
      } catch {
        throw new WordsError('unknown', 'This browser wouldn’t save it (private mode?).')
      }
      return withMine(promptId)
    },
  }
}

/** The answer this device gave to each prompt (both backends: the device remembers its own). */
export const myWords = mine
export function rememberMyWord(promptId: string, text: string) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...mine(), [promptId]: text }))
  } catch {
    // Not remembered: the cloud just won't mark it as theirs.
  }
}
