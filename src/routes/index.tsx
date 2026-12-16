import { createFileRoute } from '@tanstack/react-router'

import { Closing } from '@/components/home/closing'
import { DressCode } from '@/components/home/dress-code'
import { Hero } from '@/components/home/hero'
import { JourneyLine } from '@/components/home/journey-line'
import { OurStory } from '@/components/home/our-story'
import { PhotoStrip } from '@/components/home/photo-strip'
import { SaveTheDate } from '@/components/home/save-the-date'
import { ThePlace } from '@/components/home/the-place'
import { WordCloud } from '@/components/home/word-cloud'

export const Route = createFileRoute('/')({
  component: Home,
})

/**
 * The home page: the lights come on over the names, then an ivory sheet slides up over the
 * hero's lower edge and tells the rest, one idea per section: save the date, our story, a word
 * cloud guests add to, the photos, what to wear (in French Blue), the place, and the RSVP again under the lights.
 */
function Home() {
  return (
    <main className="overflow-x-clip">
      <Hero />
      {/* The ivory sheet slides up over the hero's lower edge. */}
      <div className="relative isolate -mt-10 rounded-t-[2.5rem] bg-ivory">
        <JourneyLine />
        <SaveTheDate />
        <OurStory />
        <WordCloud />
        <PhotoStrip />
        <DressCode />
        <ThePlace />
        <Closing />
      </div>
    </main>
  )
}
