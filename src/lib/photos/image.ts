import { PHOTO_LIMITS, PhotoError, type PhotoExt } from './types'

/**
 * Getting a guest's photo ready, in the browser: read it, shrink it to a size worth keeping, and
 * cut the small framed copy the print shows. Nothing here leaves the device.
 */

/** Where the guest framed the photo in the print's 4:5 window, like `object-position`: 0 is one edge, 1 the other. */
export type Frame = { x: number; y: number }
export const CENTRE: Frame = { x: 0.5, y: 0.5 }

/** A photo the guest picked. `ready`: read and shrunk to a JPEG. `raw`: a kind this browser can't read (HEIC outside Safari), sent as it is. */
export type Picked =
  | { kind: 'ready'; name: string; full: Blob; url: string; width: number; height: number }
  | { kind: 'raw'; name: string; file: File; ext: PhotoExt }

/** The print's window, and the framed copy cut for it. */
export const PRINT_ASPECT = 4 / 5
const THUMB = { width: 480, height: 600 }
/** The photo kept: its long edge, and about how heavy it may be. */
const LONG_EDGE = 2048
const TARGET_BYTES = 1.8 * 1024 * 1024
/** Past this a phone's browser may run out of memory reading it: say so instead of trying. */
const MAX_READ_BYTES = 40 * 1024 * 1024

const EXT_BY_TYPE: Record<string, PhotoExt> = { 'image/jpeg': 'jpg', 'image/jpg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/heic': 'heic', 'image/heif': 'heif' }
const EXT_BY_NAME: Record<string, PhotoExt> = { jpg: 'jpg', jpeg: 'jpg', png: 'png', webp: 'webp', heic: 'heic', heif: 'heif' }

/** The file's kind, by what it says it is, else by its name. */
function extOf(file: File): PhotoExt | null {
  return EXT_BY_TYPE[file.type.toLowerCase()] ?? EXT_BY_NAME[file.name.split('.').pop()?.toLowerCase() ?? ''] ?? null
}

type Source = { image: CanvasImageSource; width: number; height: number; close: () => void }

/** The picture, upright (a phone's sideways shots carry their turn in the file), or null when this browser can't read it. */
async function decode(blob: Blob): Promise<Source | null> {
  if ('createImageBitmap' in window) {
    try {
      const bitmap = await createImageBitmap(blob, { imageOrientation: 'from-image' })
      return { image: bitmap, width: bitmap.width, height: bitmap.height, close: () => bitmap.close() }
    } catch {
      // Older Safari reads some files only through an <img>: try that next.
    }
  }
  const url = URL.createObjectURL(blob)
  try {
    const img = new Image()
    img.decoding = 'async'
    img.src = url
    await img.decode()
    if (!img.naturalWidth || !img.naturalHeight) return null
    return { image: img, width: img.naturalWidth, height: img.naturalHeight, close: () => URL.revokeObjectURL(url) }
  } catch {
    URL.revokeObjectURL(url)
    return null
  }
}

const toJpeg = (canvas: HTMLCanvasElement, quality: number) => new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality))

function canvasOf(width: number, height: number) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  // A PNG's see-through parts would turn black in a JPEG: put ivory paper behind it.
  ctx.fillStyle = '#fffdf8'
  ctx.fillRect(0, 0, width, height)
  ctx.imageSmoothingQuality = 'high'
  return { canvas, ctx }
}

/**
 * Reads the file the guest chose. Rejects with a `PhotoError` whose message says what to do when
 * it isn't a photo the line can take.
 */
export async function openPhoto(file: File): Promise<Picked> {
  const ext = extOf(file)
  // The picker asks for images; anything else (a video, a document) stops here.
  if (!ext && !file.type.startsWith('image/')) throw new PhotoError('unreadable', 'That isn’t a photo we can hang. Try a JPG, PNG or HEIC.')
  if (file.size > MAX_READ_BYTES) throw new PhotoError('too-large', 'That photo is too large for the line. Try a smaller copy of it.')

  const source = await decode(file)
  if (!source) {
    // A real photo this browser can't draw (HEIC on Chrome or Android): it goes up as it is, without a preview.
    if (ext && file.size <= PHOTO_LIMITS.original) return { kind: 'raw', name: file.name, file, ext }
    if (ext) throw new PhotoError('too-large', 'This phone can’t shrink that photo, and it’s too large to send as it is. Try a JPG copy.')
    throw new PhotoError('unreadable', 'We couldn’t read that photo. Try a JPG, PNG or HEIC.')
  }

  try {
    const scale = Math.min(1, LONG_EDGE / Math.max(source.width, source.height))
    const width = Math.max(1, Math.round(source.width * scale))
    const height = Math.max(1, Math.round(source.height * scale))
    const made = canvasOf(width, height)
    if (!made) throw new PhotoError('unreadable', 'This phone couldn’t get that photo ready. Try another one.')
    made.ctx.drawImage(source.image, 0, 0, width, height)
    let full: Blob | null = null
    for (const quality of [0.86, 0.78, 0.68, 0.56]) {
      full = await toJpeg(made.canvas, quality)
      if (full && full.size <= TARGET_BYTES) break
    }
    if (!full) throw new PhotoError('unreadable', 'This phone couldn’t get that photo ready. Try another one.')
    return { kind: 'ready', name: file.name, full, url: URL.createObjectURL(full), width, height }
  } finally {
    source.close()
  }
}

/** Lets go of what `openPhoto` held for the preview. */
export function closePhoto(picked: Picked | null) {
  if (picked?.kind === 'ready') URL.revokeObjectURL(picked.url)
}

/**
 * How the photo sits in the print's window: its size as a share of the window's, and how far it
 * can travel (as a share of its own size), so CSS can place it by transform alone.
 */
export function coverFit(width: number, height: number) {
  const aspect = width / height
  // Wider than the window: it fills the height and slides sideways. Taller: the other way round.
  if (aspect > PRINT_ASPECT) return { widthPct: (aspect / PRINT_ASPECT) * 100, heightPct: 100, travelX: PRINT_ASPECT / aspect - 1, travelY: 0 }
  return { widthPct: 100, heightPct: (PRINT_ASPECT / aspect) * 100, travelX: 0, travelY: aspect / PRINT_ASPECT - 1 }
}

/** The framed copy for the print: a small JPEG, and the same as a data URL for this device to keep. */
export async function framePhoto(picked: Extract<Picked, { kind: 'ready' }>, frame: Frame): Promise<{ blob: Blob; dataUrl: string } | null> {
  const source = await decode(picked.full)
  if (!source) return null
  try {
    const made = canvasOf(THUMB.width, THUMB.height)
    if (!made) return null
    const scale = Math.max(THUMB.width / source.width, THUMB.height / source.height)
    const w = source.width * scale
    const h = source.height * scale
    made.ctx.drawImage(source.image, (THUMB.width - w) * frame.x, (THUMB.height - h) * frame.y, w, h)
    const blob = await toJpeg(made.canvas, 0.8)
    if (!blob) return null
    return { blob, dataUrl: made.canvas.toDataURL('image/jpeg', 0.72) }
  } finally {
    source.close()
  }
}
