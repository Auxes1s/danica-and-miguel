import { normalizeCode } from '@/lib/rsvp/types'

import { PHOTO_MIME, PhotoError, type PhotoErrorReason, type PhotosBackend, type WallPhoto } from './types'

/** The couple's private storage bucket. Nothing in it is public. */
const BUCKET = 'wedding-photo'
/** The home page hangs at most this many guests' prints. */
const WALL_MAX = 12

type Ticket = { id: string; photo: string; thumb: string }

/**
 * The photo line in the couple's Supabase project (supabase/migrations).
 *
 * As with the RSVP, only the publishable key is here. A photo goes up in three moves:
 * `photo_begin` checks the invitation's code and its limits and hands back a ticket (where this
 * one photo and its small copy may be put); the two files go to the private bucket, which takes
 * nothing without an open ticket; `photo_finish` marks it hung. Guests can't list, read, replace
 * or delete anything: the only photos the site ever shows are the small copies the couple chose
 * for the home page (`photo_wall`).
 */
export function supabaseBackend(projectUrl: string, publishableKey: string): PhotosBackend {
  const origin = projectUrl.replace(/\/+$/, '')
  const rpcHeaders: Record<string, string> = { apikey: publishableKey, 'Content-Type': 'application/json', Accept: 'application/json' }
  // A legacy anon key is a JWT and also goes as the bearer token; a publishable key (sb_publishable_…) never does.
  if (publishableKey.startsWith('eyJ')) rpcHeaders.Authorization = `Bearer ${publishableKey}`
  // Storage is asked the way Supabase's own client asks it: the key in both headers.
  const storageHeaders: Record<string, string> = { apikey: publishableKey, Authorization: `Bearer ${publishableKey}` }

  async function call<T>(fn: 'photo_begin' | 'photo_finish' | 'photo_wall', args: Record<string, unknown>): Promise<T> {
    let res: Response
    try {
      res = await fetch(`${origin}/rest/v1/rpc/${fn}`, { method: 'POST', headers: rpcHeaders, body: JSON.stringify(args) })
    } catch {
      throw new PhotoError('network', 'We couldn’t reach the server. Check your connection and try again.')
    }
    if (res.ok) return (await res.json()) as T
    // The functions raise `photos:<reason>` with a message written for the guest; anything else is generic.
    const body = (await res.json().catch(() => null)) as { message?: string } | null
    const [tag, ...rest] = (body?.message ?? '').split(' ')
    const reason = tag?.startsWith('photos:') ? tag.slice(7) : ''
    const known: PhotoErrorReason[] = ['not-found', 'throttled', 'full', 'invalid', 'missing']
    if ((known as string[]).includes(reason)) throw new PhotoError(reason as PhotoErrorReason, rest.join(' ') || 'Something went wrong.')
    throw new PhotoError('unknown', 'Something went wrong on our side. Please try again in a moment.')
  }

  /** One file into the bucket, at the path its ticket names. XMLHttpRequest, because `fetch` can't say how much has gone up. */
  function put(path: string, blob: Blob, type: string, onSent: (bytes: number) => void) {
    return new Promise<void>((resolve, reject) => {
      const xhr = new XMLHttpRequest()
      xhr.open('POST', `${origin}/storage/v1/object/${BUCKET}/${path}`)
      for (const [name, value] of Object.entries(storageHeaders)) xhr.setRequestHeader(name, value)
      xhr.setRequestHeader('Content-Type', type)
      xhr.setRequestHeader('x-upsert', 'false')
      // Its name never changes and neither does it: browsers may keep it for good.
      xhr.setRequestHeader('cache-control', 'max-age=31536000')
      xhr.upload.onprogress = (event) => onSent(event.loaded)
      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) return resolve()
        if (xhr.status === 413) return reject(new PhotoError('too-large', 'That photo is too large for the line. Try a smaller copy of it.'))
        reject(new PhotoError('unknown', 'The line didn’t take that photo. Please try again in a moment.'))
      }
      xhr.onerror = xhr.ontimeout = () => reject(new PhotoError('network', 'The connection dropped while your photo was going up. Try again.'))
      xhr.onabort = () => reject(new PhotoError('network', 'Your photo didn’t go up. Try again.'))
      xhr.send(blob)
    })
  }

  return {
    kind: 'supabase',
    async hang(code, upload, onProgress) {
      const p_code = normalizeCode(code)
      onProgress(0)
      const ticket = await call<Ticket>('photo_begin', { p_code, p_caption: upload.caption, p_prompt: upload.prompt, p_share: upload.share, p_ext: upload.ext })
      // The lights follow the bytes: a first glimmer for the ticket, the last one for the finish.
      const total = upload.photo.size + (upload.thumb?.size ?? 0) || 1
      const sent = (bytes: number) => onProgress(0.05 + 0.9 * Math.min(1, bytes / total))
      sent(0)
      await put(ticket.photo, upload.photo, PHOTO_MIME[upload.ext], (bytes) => sent(bytes))
      if (upload.thumb) await put(ticket.thumb, upload.thumb, 'image/jpeg', (bytes) => sent(upload.photo.size + bytes))
      const done = await call<{ id: string; at: string }>('photo_finish', { p_code, p_id: ticket.id })
      onProgress(1)
      return { id: done.id, at: done.at }
    },
    async wall() {
      const rows = ((await call<{ id: string; caption: string; thumb: string }[] | null>('photo_wall', {})) ?? []).slice(0, WALL_MAX)
      const prints = await Promise.all(
        rows.map(async (row): Promise<WallPhoto | null> => {
          try {
            const res = await fetch(`${origin}/storage/v1/object/authenticated/${BUCKET}/${row.thumb}`, { headers: storageHeaders })
            if (!res.ok) return null
            return { id: row.id, caption: row.caption ?? '', src: URL.createObjectURL(await res.blob()) }
          } catch {
            return null
          }
        }),
      )
      return prints.filter((p): p is WallPhoto => p !== null)
    },
  }
}
