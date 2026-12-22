import { Garland } from '@/components/site/fairy-lights'
import { MORE_LIGHTS } from '@/components/site/page-header'
import { WildflowerSprig } from '@/components/site/wildflower-sprig'

/**
 * Fairy lights and wildflowers on ivory paper behind the RSVP controls.
 */
export function RsvpScene() {
  return (
    <div aria-hidden className="absolute inset-0 -z-10 overflow-hidden">
      <Garland more={MORE_LIGHTS} hanging className="-top-1 -left-4 h-20 w-[calc(100%+2rem)]" sag={0.45} count={15} />
      <WildflowerSprig width={96} className="-left-8 top-[25rem] opacity-50 lg:left-4" />
    </div>
  )
}
