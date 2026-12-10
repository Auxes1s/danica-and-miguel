/**
 * The RSVP's backdrop: flat shapes of colour the clear glass of the fields, the select and the
 * slide can bend. Plain DOM on purpose: the glass sees colour, shapes and text, never filters.
 */
export function RsvpScene() {
  return (
    <div aria-hidden className="absolute inset-0 -z-10 overflow-hidden">
      <span className="absolute -top-32 -right-28 size-[24rem] rounded-full bg-blush" />
      <span className="absolute top-40 -left-24 size-56 rounded-full bg-apricot" />
      <span className="absolute top-[22rem] right-8 size-20 rounded-full bg-terracotta" />
      <span className="absolute top-[34rem] -right-20 size-72 rounded-full bg-sage/70" />
    </div>
  )
}
