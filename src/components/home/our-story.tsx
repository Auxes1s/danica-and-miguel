import { wedding } from '@/content/wedding'

import { Heading } from './heading'

/**
 * The homepage's journey line grows leaves beside the chapters in `wedding.story`.
 */
export function OurStory() {
  const { story } = wedding
  return (
    <section aria-labelledby="our-story" className="px-6 pt-20">
      <Heading id="our-story" eyebrow="Our story">
        How we got <em className="text-ink">here</em>
      </Heading>
      <ol className="mt-12 flex flex-col gap-12 pl-12">
        {story.map((chapter) => (
          <li key={chapter.id} data-journey-chapter>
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
