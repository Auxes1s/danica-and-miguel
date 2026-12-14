import { createFileRoute } from '@tanstack/react-router'
import { useEffect } from 'react'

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
  // The page behind is French Blue while the hero is on screen, so a pull down past the top
  // shows blue above it; ivory once the hero has gone, so a pull up past the foot shows ivory.
  useEffect(() => {
    const html = document.documentElement
    let frame = 0
    const update = () => {
      frame = 0
      if (scrollY < innerHeight) html.dataset.top = 'blue'
      else delete html.dataset.top
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    addEventListener('scroll', onScroll, { passive: true })
    return () => {
      removeEventListener('scroll', onScroll)
      cancelAnimationFrame(frame)
      delete html.dataset.top
    }
  }, [])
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
