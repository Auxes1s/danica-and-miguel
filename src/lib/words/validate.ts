import { wedding, type WordPrompt } from '@/content/wedding'

/**
 * The rules an answer meets, in the browser for the guest's convenience. The Supabase function
 * `words_submit` applies the same ones (supabase/migrations): keep the two in step.
 */
export const MAX_CHARS = 24

/**
 * Words the cloud never shows, matched against each word of an answer (and the answer with
 * its spaces removed). A courtesy, not a wall: the couple can hide anything else in Supabase.
 * Keep in step with `private.word_blocklist` in the migration.
 */
const BLOCKED = [
  'fuck', 'fucking', 'fucker', 'shit', 'bitch', 'cunt', 'dick', 'cock', 'pussy', 'whore', 'slut',
  'bastard', 'asshole', 'nigger', 'nigga', 'faggot', 'fag', 'retard', 'rape', 'porn', 'sex',
  'puta', 'putangina', 'putang', 'tangina', 'gago', 'gaga', 'tanga', 'bobo', 'ulol', 'tarantado',
  'pakyu', 'kantot', 'pokpok', 'puke', 'titi', 'burat', 'divorce',
]

/** One form for every answer: Unicode-normalized, lower case, single spaces, no stray punctuation at the ends. */
export function normalizeWord(raw: string) {
  return raw
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\u2018\u2019\u02bc`]/g, "'")
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}!?]+$/gu, '')
}

/** Why an answer can't go in the cloud, written for the guest, or null when it can. */
export function wordProblem(prompt: WordPrompt, raw: string): string | null {
  const text = normalizeWord(raw)
  if (!text) return 'Type a word first.'
  if (prompt.choices) return prompt.choices.some((c) => normalizeWord(c) === text) ? null : 'Pick one of the answers.'
  if (text.length > MAX_CHARS) return `A little shorter: ${MAX_CHARS} letters at most.`
  if (!/^[\p{L}\p{M}\p{N}' \-!?]+$/u.test(text)) return 'Letters only, please.'
  const words = text.split(' ')
  if (words.length > prompt.maxWords) return prompt.maxWords === 1 ? 'Just one word.' : `${prompt.maxWords} words at most.`
  const flat = words.join('')
  if (words.some((w) => BLOCKED.includes(w.replace(/[^\p{L}]/gu, ''))) || BLOCKED.includes(flat)) return 'Let’s keep it sweet.'
  return null
}

export const promptById = (id: string) => wedding.words.prompts.find((p) => p.id === id)
