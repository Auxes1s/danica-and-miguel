import { PHOTO_LIMITS, PhotoError, type PhotosBackend } from './types'

/** Long enough to watch the lights come on along the line, as they will for a real upload. */
const DURATION = 1600

/**
 * The preview's photo line: nothing leaves the device. The lights still follow a pretend upload,
 * and the print is kept by this browser (the device's own memory, in `index.ts`). `count` tells how
 * many this invitation has hung here, to keep the same limit as the real line.
 */
export function demoBackend(count: (code: string) => number): PhotosBackend {
  return {
    kind: 'demo',
    hang(code, _upload, onProgress) {
      if (count(code) >= PHOTO_LIMITS.perInvitation) return Promise.reject(new PhotoError('full', 'This invitation already has three photos on our line.'))
      return new Promise((resolve) => {
        const start = performance.now()
        const tick = () => {
          const done = Math.min(1, (performance.now() - start) / DURATION)
          onProgress(done)
          if (done < 1) setTimeout(tick, 60)
          else resolve({ id: crypto.randomUUID(), at: new Date().toISOString() })
        }
        tick()
      })
    },
    wall: async () => [],
  }
}
