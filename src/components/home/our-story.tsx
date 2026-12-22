import { wedding } from '@/content/wedding'

import { Heading } from './heading'

/**
 * The homepage's journey line grows leaves beside the chapters in `wedding.story`. From 48rem up
 * the line runs down the middle and the chapters stand to either side of it in turn.
 */
export function OurStory() {
  const { story } = wedding
  return (
    <section aria-labelledby="our-story" className="wrap px-6 pt-20 md:px-0 md:pt-28 md:pb-10">
      <Heading id="our-story" eyebrow="Our story">
        How we got <em className="text-ink">here</em>
      </Heading>
      <ol className="mt-12 flex flex-col gap-12 pl-12 md:mt-28 md:gap-10 md:pl-0">
        {story.map((chapter, i) => (
          <li key={chapter.id} data-journey-chapter className={`md:w-1/2 ${i % 2 ? 'md:pr-14 md:text-right' : 'md:self-end md:pl-14'}`}>
            <div className="reveal">
              <p className="text-eyebrow font-medium text-olive uppercase">{chapter.when}</p>
              <h3 className="mt-2 font-serif text-[2rem] leading-[1.05] text-ink">{chapter.title}</h3>
              <p className="mt-2 text-ink-soft">{chapter.body}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  )
}
