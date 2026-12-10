import { ArrowRight02Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { Link, createFileRoute } from '@tanstack/react-router'

import { GlassButton, GlassCard } from '@/components/liquid-glass'
import { AddToCalendar } from '@/components/site/add-to-calendar'
import { Countdown } from '@/components/site/countdown'
import { DraftMark } from '@/components/site/draft-mark'
import { FairyLights } from '@/components/site/fairy-lights'
import { Glow } from '@/components/site/glow'
import { Letters } from '@/components/site/letters'
import { Monogram } from '@/components/site/monogram'
import { Sprig } from '@/components/site/sprig'
import { venueById, wedding } from '@/content/wedding'
import { formatLongDate, formatShortDate, formatTime } from '@/lib/format'

export const Route = createFileRoute('/')({
  // The browser's bars take the hero's French Blue on this page.
  head: () => ({ meta: [{ name: 'theme-color', content: '#0072bb' }] }),
  component: Home,
})

const { first, second } = wedding.couple

function Home() {
  return (
    <main className="pb-dock overflow-x-clip">
      <Hero />
      {/* An ivory sheet that slides up over the hero's lower edge. */}
      <div className="relative -mt-10 rounded-t-[2.5rem] bg-ivory">
        <Invitation />
        <Photo />
        <TheDay />
        <Closing />
      </div>
    </main>
  )
}

/**
 * French Blue, with a string of warm fairy lights across the top and greenery in the corners.
 * The two drops meet, the names arrive letter by letter, and the countdown sits on a pane of
 * ivory glass that bends the lights. Behind the glass only what it can see: colour, gradients,
 * text and inline SVG.
 */
function Hero() {
  return (
    <section className="pt-safe relative isolate flex min-h-[calc(100svh+2.5rem)] flex-col overflow-hidden bg-linear-to-b from-french to-[#0a5f9e] px-6 pb-[calc(var(--dock-room)+2.5rem)]">
      <FairyLights className="-top-1 -left-4 h-28 w-[calc(100%+2rem)]" sag={0.55} count={17} wire="rgb(251 248 241 / 0.4)" />
      <Glow light="warm" strength={0.28} className="-top-24 left-1/2 -z-10 size-[30rem] -translate-x-1/2" />
      <Glow light="sky" strength={0.35} className="-right-40 bottom-24 -z-10 size-[26rem]" />
      <Sprig className="-bottom-2 -left-6 -z-10 h-56 w-48 opacity-90" light="#b9c9a6" deep="#7f9663" />
      <Sprig flip className="-right-8 bottom-40 -z-10 h-40 w-36 opacity-80" light="#b9c9a6" deep="#7f9663" />

      <div className="relative mt-6 flex min-h-12 items-center justify-center">
        <Monogram first={first} second={second} />
        <div className="absolute right-0">
          <DraftMark className="bg-ivory text-french" />
        </div>
      </div>

      <p className="enter mt-12 text-center text-eyebrow font-medium text-ivory/85 uppercase [--after:600ms]">Join us for the wedding of</p>
      <h1 className="mt-4 text-center font-serif leading-[0.86] tracking-[-0.015em] text-ivory" style={{ fontSize: 'clamp(4.75rem, 24vw, 8.5rem)' }}>
        <Letters text={first} delay={800} className="block" />
        <span className="letter block py-1 text-[0.5em] leading-none text-glow italic" style={{ '--d': '1250ms' } as React.CSSProperties} aria-hidden>
          &amp;
        </span>
        <Letters text={second} delay={1400} className="block" />
      </h1>

      <div className="mt-8 flex flex-col items-center gap-3 text-center">
        <span aria-hidden className="draw h-px w-24 bg-ivory/60 [--after:1900ms]" />
        <p className="enter text-lead text-ivory [--after:2000ms]">{formatLongDate(wedding.startsAt)}</p>
        <p className="enter -mt-2 text-ivory/80 [--after:2100ms]">{wedding.city}</p>
      </div>

      <div className="mt-auto flex flex-col gap-3 pt-10">
        <Countdown to={wedding.startsAt} className="enter [--after:2300ms]" />
        <GlassButton asChild size="lg" material="tinted" className="enter bg-ivory text-french [--after:2450ms]" icon={<HugeiconsIcon icon={ArrowRight02Icon} />}>
          <Link to="/rsvp" viewTransition>
            RSVP
          </Link>
        </GlassButton>
        <p className="enter text-center text-sm text-ivory/85 [--after:2550ms]">Kindly reply by {formatShortDate(wedding.rsvp.deadline)}</p>
      </div>
    </section>
  )
}

/** A small sprig between sections: greenery as punctuation. */
function Divider() {
  return (
    <div aria-hidden className="relative mx-auto h-14 w-16">
      <Sprig className="inset-0 size-full" />
    </div>
  )
}

function Invitation() {
  return (
    <section className="reveal px-8 pt-16 pb-14 text-center">
      <p className="text-eyebrow font-medium text-olive uppercase">Together with their families</p>
      <p className="mt-6 font-serif text-[2.6rem] leading-[1.05] text-french">
        {first} &amp; {second}
        <br />
        <em className="text-ink">invite you</em> to celebrate
        <br />
        their wedding
      </p>
      <p className="mx-auto mt-6 max-w-[30ch] text-ink-soft">A relaxed evening in the garden, under the lights, with the people we love most.</p>
      <div className="mt-10">
        <Divider />
      </div>
    </section>
  )
}

/**
 * PLACEHOLDER: an engagement photo in an arch, the shape of a garden doorway, with a pane of
 * glass holding its caption. Until there is a photo, a gradient stands in (warm light into
 * French Blue): the glass bends it the same way. Put the photo in public/ and an <img> in place
 * of the gradient.
 */
function Photo() {
  return (
    <figure className="reveal relative isolate mx-6 overflow-hidden rounded-tl-[50%_37.5%] rounded-tr-[50%_37.5%] rounded-b-[2rem]">
      <div aria-hidden className="aspect-[3/4] w-full bg-[radial-gradient(120%_85%_at_30%_18%,#fff4d6_0%,#ffcf7f_14%,#a9cdee_42%,#0072bb_82%,#0b4f86_100%)]" />
      <FairyLights className="top-[12%] left-0 h-16 w-full" sag={0.5} count={11} wire="rgb(251 248 241 / 0.45)" />
      <figcaption className="absolute inset-x-4 bottom-4">
        <GlassCard tint={0.6} blur={6} className="rounded-[1.5rem] px-5 py-4 text-center">
          <p className="font-serif text-2xl text-french">[Your engagement photo]</p>
          <p className="mt-0.5 text-sm text-ink-soft">[Where and when it was taken]</p>
        </GlassCard>
      </figcaption>
    </figure>
  )
}

function TheDay() {
  return (
    <section className="px-6 pt-20 pb-8">
      <div className="reveal text-center">
        <p className="text-eyebrow font-medium text-olive uppercase">The day</p>
        <h2 className="mt-3 font-serif text-title text-french">{formatLongDate(wedding.startsAt)}</h2>
      </div>
      <ol className="reveal mt-10 flex flex-col">
        {wedding.schedule.map((item) => (
          <li key={item.id} className="grid grid-cols-[5.25rem_1fr] items-baseline gap-4 border-t border-sage/40 py-5 last:border-b">
            <time dateTime={item.startsAt} className="font-serif text-[1.6rem] leading-none text-french">
              {formatTime(item.startsAt)}
            </time>
            <div>
              <p className="text-lead leading-tight text-ink">{item.title}</p>
              <p className="mt-1 text-sm text-ink-soft">{venueById(item.venueId)?.name}</p>
            </div>
          </li>
        ))}
      </ol>
      <div className="mt-8 flex flex-col items-center gap-4">
        <AddToCalendar />
        <Link to="/details" viewTransition className="py-2 text-sm text-ink-soft underline decoration-sage underline-offset-[6px]">
          Travel, attire and everything else
        </Link>
      </div>
    </section>
  )
}

function Closing() {
  return (
    <section className="relative isolate mx-4 mt-16 overflow-hidden rounded-[2rem] bg-french px-6 pt-24 pb-10 text-center">
      <FairyLights className="top-0 -left-4 h-24 w-[calc(100%+2rem)]" sag={0.6} count={13} wire="rgb(251 248 241 / 0.4)" />
      <Glow light="warm" strength={0.25} className="-top-20 left-1/2 -z-10 size-[24rem] -translate-x-1/2" />
      <Sprig className="-right-6 -bottom-4 -z-10 h-40 w-36 opacity-90" light="#b9c9a6" deep="#7f9663" />
      <p className="reveal font-serif text-[3.1rem] leading-none text-ivory">
        Will you <em className="text-glow">join us?</em>
      </p>
      <div className="mt-8">
        <GlassButton asChild size="lg" material="tinted" className="w-full bg-ivory text-french" icon={<HugeiconsIcon icon={ArrowRight02Icon} />}>
          <Link to="/rsvp" viewTransition>
            Reply now
          </Link>
        </GlassButton>
      </div>
      <p className="mt-3 text-sm text-ivory/85">Kindly reply by {formatLongDate(wedding.rsvp.deadline)}</p>

      <footer className="mt-14 flex flex-col items-center gap-2">
        <p className="font-serif text-5xl tracking-[0.04em] text-ivory">{wedding.couple.monogram}</p>
        <p className="text-eyebrow text-ivory/75 uppercase">{wedding.couple.hashtag}</p>
      </footer>
    </section>
  )
}
