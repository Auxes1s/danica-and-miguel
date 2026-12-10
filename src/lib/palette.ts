/**
 * The palette in JavaScript, for what can't read CSS variables: the kit's Switch and Checkbox
 * (`color` takes a hex, not a variable) and the RSVP's wave of colour (`sweepPage`). Keep these
 * in step with the `--color-*` values in styles.css.
 */
export const PALETTE = {
  night: '#140b0e',
  ivory: '#f6ecdf',
  champagne: '#e9d3a6',
  rose: '#e2a6ad',
  berry: '#b04a5e',
  wine: '#7a2236',
  ember: '#e8935c',
} as const

/** The wave that turns the page when an RSVP is sent, from its back to its front: deep, vivid, light, pale. */
export const SWEEP_COLORS = ['#3a0f1c', PALETTE.berry, PALETTE.rose, '#f3dfc0']
