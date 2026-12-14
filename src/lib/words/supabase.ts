import { WordsError, type WordCount, type WordsBackend } from './types'
import { normalizeWord } from './validate'

/**
 * The cloud in the couple's Supabase project, through two database functions:
 * `words_list(p_prompt)` and `words_submit(p_prompt, p_device, p_text)` (supabase/migrations).
 *
 * As with the RSVP: only the publishable key is here, `anon` may call those two functions and
 * nothing else, arguments travel as JSON to typed parameters (no SQL is built), and the function
 * checks every answer again, limits how often one client may post, and never returns hidden words.
 * `p_device` is a random id this browser keeps, so answering again changes the answer.
 */
const DEVICE_KEY = 'md:device'

function deviceId() {
  try {
    let id = localStorage.getItem(DEVICE_KEY)
    if (!id) {
      id = crypto.randomUUID()
      localStorage.setItem(DEVICE_KEY, id)
    }
    return id
  } catch {
    return crypto.randomUUID()
  }
}

export function supabaseBackend(projectUrl: string, publishableKey: string): WordsBackend {
  const base = `${projectUrl.replace(/\/+$/, '')}/rest/v1/rpc`
  const headers: Record<string, string> = { apikey: publishableKey, 'Content-Type': 'application/json', Accept: 'application/json' }
  if (publishableKey.startsWith('eyJ')) headers.Authorization = `Bearer ${publishableKey}`

  async function call(fn: 'words_list' | 'words_submit', args: Record<string, unknown>): Promise<WordCount[]> {
    let res: Response
    try {
      res = await fetch(`${base}/${fn}`, { method: 'POST', headers, body: JSON.stringify(args) })
    } catch {
      throw new WordsError('network', 'We couldn’t reach the server. Try again in a moment.')
    }
    if (res.ok) return ((await res.json()) as WordCount[] | null) ?? []
    // The function raises `words:<reason> <message for the guest>`; anything else is generic.
    const body = (await res.json().catch(() => null)) as { message?: string } | null
    const [tag, ...rest] = (body?.message ?? '').split(' ')
    const reason = tag?.startsWith('words:') ? tag.slice(6) : ''
    if (reason === 'invalid' || reason === 'throttled') throw new WordsError(reason, rest.join(' ') || 'Something went wrong.')
    throw new WordsError('unknown', 'Something went wrong on our side. Please try again.')
  }

  return {
    kind: 'supabase',
    initial: () => [],
    list: (promptId) => call('words_list', { p_prompt: promptId }),
    submit: (promptId, text) => call('words_submit', { p_prompt: promptId, p_device: deviceId(), p_text: normalizeWord(text) }),
  }
}
