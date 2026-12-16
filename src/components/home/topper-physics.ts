/**
 * How the cake-topper pair move, with no page in it (so it can be run and checked on its own):
 * two figures standing on their feet, each a damped spring about upright, like a roly-poly toy.
 * Angles are in degrees, clockwise: a positive lean takes the bride towards the groom, and the
 * groom away from her.
 */
export type Figure = { angle: number; velocity: number; target: number; held: boolean }
export type Pair = { bride: Figure; groom: Figure; kissUntil: number; armed: boolean }

/** Let go, a figure sways past upright a few times before it stands still. */
const FREE = { stiffness: 58, damping: 4.2 }
/** Held, it follows the finger closely and without a wobble. */
const HELD = { stiffness: 260, damping: 26 }
/** Their heads meet when her lean towards him and his towards her add up to this. */
export const MEET = 16.5
/** How far each leans in for a kiss, and how far one held close draws the other in. */
const LEAN_IN = 10
/** How far a finger can lean a figure: well away from the other, less far towards them. */
export const REACH = { away: 24, towards: 11 }
/** Quieter than this (degrees, degrees a second), they are standing still. */
const STILL = { angle: 0.05, velocity: 0.4 }

const figure = (): Figure => ({ angle: 0, velocity: 0, target: 0, held: false })

/** The two of them, upright and still. */
export const newPair = (): Pair => ({ bride: figure(), groom: figure(), kissUntil: 0, armed: true })

/** Stand them upright at once, with no push saved up for later. */
export function rest(pair: Pair) {
  Object.assign(pair.bride, figure())
  Object.assign(pair.groom, figure())
  pair.kissUntil = 0
  pair.armed = true
}

/**
 * Move the pair on by `dt` seconds, at time `now` (ms, the clock `kissUntil` is on).
 * `kissed` is true on the one frame their heads meet; `still` once nothing is left to move.
 */
export function step(pair: Pair, dt: number, now: number) {
  const { bride, groom } = pair
  const kissing = now < pair.kissUntil
  // Left alone, each leans in for a kiss, or towards the other when a finger brings them close.
  if (!bride.held) bride.target = kissing ? LEAN_IN : groom.held && groom.angle < -4 ? Math.min(LEAN_IN, (-groom.angle - 4) * 1.1) : 0
  if (!groom.held) groom.target = kissing ? -LEAN_IN : bride.held && bride.angle > 4 ? -Math.min(LEAN_IN, (bride.angle - 4) * 1.1) : 0
  for (const f of [bride, groom]) {
    const { stiffness, damping } = f.held ? HELD : FREE
    f.velocity += ((f.target - f.angle) * stiffness - f.velocity * damping) * dt
    f.angle += f.velocity * dt
  }

  // Their heads can't pass through each other: the one being held pushes the other back, and two
  // free ones part the difference and lose most of their closing speed.
  let kissed = false
  const through = bride.angle - groom.angle - MEET
  if (through > 0) {
    if (bride.held && !groom.held) {
      groom.angle += through
      groom.velocity = Math.max(groom.velocity, bride.velocity)
    } else if (groom.held && !bride.held) {
      bride.angle -= through
      bride.velocity = Math.min(bride.velocity, groom.velocity)
    } else {
      bride.angle -= through / 2
      groom.angle += through / 2
      const closing = bride.velocity - groom.velocity
      if (closing > 0) {
        bride.velocity -= closing * 0.65
        groom.velocity += closing * 0.65
      }
    }
    // One kiss a meeting: they must come apart before the next one counts.
    if (pair.armed) {
      pair.armed = false
      kissed = true
    }
  } else if (bride.angle - groom.angle < MEET * 0.6) {
    pair.armed = true
  }

  const quiet = (f: Figure) => !f.held && Math.abs(f.angle) < STILL.angle && Math.abs(f.velocity) < STILL.velocity
  return { kissed, still: !kissing && quiet(bride) && quiet(groom) }
}
