import { RsvpError, normalizeCode, type Lookup, type Reply, type RsvpBackend, type SavedReply } from './types'

/**
 * Replies in the couple's Supabase project, through exactly two database functions:
 * `rsvp_lookup(p_code)` and `rsvp_submit(p_code, p_reply)` (supabase/migrations).
 *
 * Security, in short (docs/SUPABASE.md has the whole of it):
 * - The key here is the project's *publishable* key: it is meant to be public, and it only
 *   reaches what the `anon` role is granted, which is those two functions and nothing else.
 *   The tables live in a schema the API does not expose, with row-level security on.
 * - Nothing here builds SQL. Arguments travel as JSON values to typed function parameters,
 *   and the functions run fixed statements: there is no query text to inject into.
 * - The functions check the code, the guests, every choice and every length, limit wrong
 *   guesses per client, and refuse replies after the deadline.
 * - No dependency: plain `fetch` to PostgREST's RPC endpoint keeps the phone bundle small.
 */
export function supabaseBackend(projectUrl: string, publishableKey: string): RsvpBackend {
  const base = `${projectUrl.replace(/\/+$/, '')}/rest/v1/rpc`
  const headers: Record<string, string> = { apikey: publishableKey, 'Content-Type': 'application/json', Accept: 'application/json' }
  // A legacy anon key is a JWT and also goes as the bearer token; a publishable key (sb_publishable_…) never does.
  if (publishableKey.startsWith('eyJ')) headers.Authorization = `Bearer ${publishableKey}`

  async function call<T>(fn: 'rsvp_lookup' | 'rsvp_submit', args: Record<string, unknown>): Promise<T> {
    let res: Response
    try {
      res = await fetch(`${base}/${fn}`, { method: 'POST', headers, body: JSON.stringify(args) })
    } catch {
      throw new RsvpError('network', 'We couldn’t reach the server. Check your connection and try again.')
    }
    if (res.ok) return (await res.json()) as T
    // The functions raise `rsvp:<reason>` with a message written for the guest; anything else is generic.
    const body = (await res.json().catch(() => null)) as { message?: string; hint?: string } | null
    const [tag, ...rest] = (body?.message ?? '').split(' ')
    const reason = tag?.startsWith('rsvp:') ? tag.slice(5) : ''
    if (reason === 'not-found' || reason === 'throttled' || reason === 'closed' || reason === 'invalid') throw new RsvpError(reason, rest.join(' ') || 'Something went wrong.')
    throw new RsvpError('unknown', 'Something went wrong on our side. Please try again in a moment.')
  }

  return {
    kind: 'supabase',
    lookup: (code) => call<Lookup | null>('rsvp_lookup', { p_code: normalizeCode(code) }),
    submit: (code, reply: Reply) => call<SavedReply>('rsvp_submit', { p_code: normalizeCode(code), p_reply: reply }),
  }
}
