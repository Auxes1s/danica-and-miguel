import { GlassButton } from '@/components/liquid-glass'

/**
 * Two drops, one body: the couple's initials as two droplets of glass, 8 px apart. The kit's
 * glass melts two buttons into one body once they are under 6 px apart, as two drops of water
 * do, and a held button follows the finger a little way. Hold one and pull it towards the
 * other, and the two become one.
 *
 * Decorative: hidden from screen readers and out of the tab order; the names are on the page.
 */
export function Monogram({ first, second }: { first: string; second: string }) {
  return (
    <div aria-hidden className="flex items-center gap-2">
      <GlassButton size="lg" tint={0.3} tabIndex={-1} className="w-12 !px-0 font-serif !text-[1.6rem] font-normal">
        {first.charAt(0)}
      </GlassButton>
      <GlassButton size="lg" tint={0.3} tabIndex={-1} className="w-12 !px-0 font-serif !text-[1.6rem] font-normal">
        {second.charAt(0)}
      </GlassButton>
    </div>
  )
}
