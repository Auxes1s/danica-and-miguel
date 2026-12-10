import { wedding } from '@/content/wedding'

import { Heading } from './heading'

const LEAF = 'M0 0 C7 -9 21 -9 28 0 C21 9 7 9 0 0Z'

/** Where a chapter begins: a bud on the vine, two leaves opening from it. */
function Bud({ flip = false }: { flip?: boolean }) {
  return (
    <svg aria-hidden viewBox="0 0 40 40" className="absolute -top-3.5 -left-[3.3125rem] size-10">
      <g transform={flip ? 'translate(40 0) scale(-1 1)' : undefined}>
        <path d={LEAF} fill="#9aab8a" transform="translate(20 21) rotate(-52) scale(0.66)" />
        <path d={LEAF} fill="#5d6f45" opacity="0.9" transform="translate(20 22) rotate(-140) scale(0.54)" />
        <circle cx="20" cy="22" r="3.4" fill="#fbf8f1" stroke="#5d6f45" strokeWidth="1.4" />
      </g>
    </svg>
  )
}

/** Two small leaves on the vine between chapters. */
function Sprout({ flip = false }: { flip?: boolean }) {
  return (
    <svg aria-hidden viewBox="0 0 32 32" className="absolute -bottom-10 -left-[3.0625rem] size-8">
      <g transform={flip ? 'translate(32 0) scale(-1 1)' : undefined}>
        <path d={LEAF} fill="#9aab8a" opacity="0.9" transform="translate(16 20) rotate(-38) scale(0.46)" />
        <path d={LEAF} fill="#9aab8a" opacity="0.75" transform="translate(16 12) rotate(-150) scale(0.38)" />
      </g>
    </svg>
  )
}

/**
 * Our story: a few short chapters down a vine, which grows beside them as the page scrolls by.
 * The chapters are in `wedding.story`.
 */
export function OurStory() {
  const { story } = wedding
  return (
    <section aria-labelledby="our-story" className="px-6 pt-20">
      <Heading id="our-story" eyebrow="Our story">
        How we got <em className="text-ink">here</em>
      </Heading>
      <ol className="relative mt-12 flex flex-col gap-12 pl-12">
        <span aria-hidden className="grow absolute top-2 bottom-3 left-[0.9375rem] w-[1.5px] rounded-full bg-sage" />
        {story.map((chapter, i) => (
          <li key={chapter.id} className="reveal relative">
            <Bud flip={i % 2 === 1} />
            {i < story.length - 1 && <Sprout flip={i % 2 === 0} />}
            <p className="text-eyebrow font-medium text-olive uppercase">{chapter.when}</p>
            <h3 className="mt-2 font-serif text-[2rem] leading-[1.05] text-ink">{chapter.title}</h3>
            <p className="mt-2 text-ink-soft">{chapter.body}</p>
          </li>
        ))}
      </ol>
    </section>
  )
}
