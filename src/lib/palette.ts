/**
 * The palette in JavaScript, for what can't read CSS variables: the kit's Switch and Checkbox
 * (`color` takes a hex, not a variable) and the RSVP's wave of colour (`sweepPage`). Keep these
 * in step with the `--color-*` values in styles.css.
 */
export const PALETTE = {
  ivory: '#fbf8f1',
  /** The wedding's official colour. */
  french: '#0072bb',
  sky: '#a9cdee',
  deep: '#0b4f86',
  mist: '#d3e5f5',
} as const

/** The wave that turns the page when an RSVP is sent, from its back to its front: deep, vivid, light, pale. */
export const SWEEP_COLORS = [PALETTE.deep, PALETTE.french, PALETTE.sky, PALETTE.mist]

/** Greenery on French Blue: the theme's sage, lifted to read on the blue (Sprig, and FairyLights' leaves). */
export const GREENS_ON_BLUE = { light: '#b9c9a6', deep: '#7f9663' }
