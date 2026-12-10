/**
 * The palette in JavaScript, for what can't read CSS variables: the kit's Switch and Checkbox
 * (`color` takes a hex, not a variable) and the RSVP's wave of colour (`sweepPage`). Keep these
 * in step with the `--color-*` values in styles.css.
 */
export const PALETTE = {
  paper: '#f6f0e6',
  ink: '#231b17',
  wine: '#6b1e2e',
  terracotta: '#c8643b',
  apricot: '#f0a35e',
  blush: '#f2cfc0',
  sage: '#8e9f86',
} as const

/** The wave that turns the page when an RSVP is sent, from its back to its front: deep, vivid, light, pale. */
export const SWEEP_COLORS = [PALETTE.wine, PALETTE.terracotta, PALETTE.apricot, '#f8e6d2']
