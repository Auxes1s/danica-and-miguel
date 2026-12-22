import { ArrowRight02Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { Link } from '@tanstack/react-router'

import { wedding } from '@/content/wedding'

/**
 * The dress code, in French Blue: the code and its line (placeholders in `wedding.attire`), the
 * palette as swatches of cloth laid one over the next, and the way to the rest in Details. It
 * says only what `wedding.attire` says: the code itself is still to come. (`overflow-clip`, not
 * hidden: a hidden overflow is a scroller, and the reveals inside would watch it, not the page.)
 */
export function DressCode() {
  const { attire } = wedding
  return (
    <section
      aria-labelledby="dress-code"
      className="relative isolate panel mt-20 overflow-clip rounded-[2rem] bg-french px-6 pt-14 pb-10 text-center [--focus:var(--color-ivory)] md:mt-28 md:grid md:grid-cols-2 md:items-center md:gap-x-12 md:p-12 md:text-left lg:gap-x-20 lg:p-20"
    >
      <div className="reveal">
        <p className="text-eyebrow font-medium text-ivory uppercase">Dress code</p>
        <h2 id="dress-code" className="mt-3 font-serif text-display text-ivory">
          {attire.code}
        </h2>
        <p className="mx-auto mt-4 max-w-[30ch] text-ivory md:mx-0 md:max-w-[38ch]">{attire.description}</p>
      </div>
      <div className="reveal mt-9 md:col-start-2 md:row-span-2 md:row-start-1 md:mt-0 md:text-center">
        <ul aria-label="Our colours" className="flex justify-center">
          {attire.palette.map((c, i) => (
            <li key={i} className="-ml-3 size-14 rounded-full ring-2 ring-ivory first:ml-0 lg:-ml-4 lg:size-24" style={{ background: c.hex }}>
              <span className="sr-only">{c.name}</span>
            </li>
          ))}
        </ul>
        <p className="mt-4 font-serif text-2xl text-ivory italic">Our colour is {attire.palette[0].name}</p>
      </div>
      <Link
        to="/details"
        viewTransition
        className="mt-6 inline-flex md:justify-self-start min-h-11 items-center gap-2 text-sm font-medium text-ivory underline decoration-ivory/50 underline-offset-[6px]"
      >
        What to wear
        <HugeiconsIcon icon={ArrowRight02Icon} className="size-4" />
      </Link>
    </section>
  )
}
