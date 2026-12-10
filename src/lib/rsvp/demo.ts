import { replyProblem, rsvpClosed } from './validate'
import { RsvpError, normalizeCode, type Party, type Reply, type RsvpBackend, type SavedReply } from './types'

/**
 * The preview's backend: obviously fake invitations, and replies kept in this browser only
 * (localStorage). Used until the site is given a Supabase project (see docs/SUPABASE.md). No
 * real guest belongs here: this file is public, like the rest of the repository.
 */
export const DEMO_PARTIES: Party[] = [
  {
    code: 'SAMPLE23',
    label: '[Sample] The Demo Household',
    plusOneAllowed: false,
    guests: [
      { id: 'demo-alex', name: 'Alex Sample' },
      { id: 'demo-jordan', name: 'Jordan Sample' },
    ],
  },
  {
    code: 'SAMPLE45',
    label: '[Sample] Riley Placeholder',
    plusOneAllowed: true,
    guests: [{ id: 'demo-riley', name: 'Riley Placeholder' }],
  },
  {
    code: 'SAMPLE67',
    label: '[Sample] The Example Family',
    plusOneAllowed: false,
    guests: [
      { id: 'demo-sam', name: 'Sam Example' },
      { id: 'demo-casey', name: 'Casey Example' },
      { id: 'demo-kit', name: 'Kit Example' },
    ],
  },
]

const KEY = 'md:demo-replies'
/** Long enough to see the glass wait, as it will for a real request. */
const LATENCY = 700

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

function load(): Record<string, SavedReply> {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}')
  } catch {
    return {}
  }
}

export function demoBackend(): RsvpBackend {
  return {
    kind: 'demo',
    async lookup(raw) {
      await wait(LATENCY)
      const code = normalizeCode(raw)
      const party = DEMO_PARTIES.find((p) => p.code === code)
      return party ? { party, reply: load()[code] ?? null } : null
    },
    async submit(raw, reply: Reply) {
      await wait(LATENCY * 1.5)
      const code = normalizeCode(raw)
      const party = DEMO_PARTIES.find((p) => p.code === code)
      if (!party) throw new RsvpError('not-found', 'We couldn’t find that invitation.')
      if (rsvpClosed()) throw new RsvpError('closed', 'Replies have closed.')
      const problem = replyProblem(party, reply)
      if (problem) throw new RsvpError('invalid', problem)
      const saved: SavedReply = { ...reply, updatedAt: new Date().toISOString() }
      try {
        localStorage.setItem(KEY, JSON.stringify({ ...load(), [code]: saved }))
      } catch {
        throw new RsvpError('unknown', 'This browser wouldn’t save the reply (private mode?).')
      }
      return saved
    },
  }
}
