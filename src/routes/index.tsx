import { createFileRoute } from '@tanstack/react-router'

import { Closing } from '@/components/home/closing'
import { DressCode } from '@/components/home/dress-code'
import { Hero } from '@/components/home/hero'
import { OurStory } from '@/components/home/our-story'
import { PhotoStrip } from '@/components/home/photo-strip'
import { SaveTheDate } from '@/components/home/save-the-date'
import { ThePlace } from '@/components/home/the-place'

export const Route = createFileRoute('/')({
  // The browser's bars take the hero's French Blue on this page.
  head: () => ({ meta: [{ name: 'theme-color', content: '#0072bb' }] }),
  component: Home,
})

/**
 * The home page: the lights come on over the names, then an ivory sheet slides up over the
 * hero's lower edge and tells the rest, one idea per section: save the date, our story, the
 * photos, what to wear (in French Blue), the place, and the RSVP again under the lights.
 */
function Home() {
  return (
    <main className="overflow-x-clip">
      <Hero />
      {/* The sheet keeps its own ivory (the page behind is French Blue while the hero is up) and
          the room the tab bar needs at the foot. */}
      <div className="pb-dock relative -mt-10 rounded-t-[2.5rem] bg-ivory">
        <SaveTheDate />
        <OurStory />
        <PhotoStrip />
        <DressCode />
        <ThePlace />
        <Closing />
      </div>
    </main>
  )
}
