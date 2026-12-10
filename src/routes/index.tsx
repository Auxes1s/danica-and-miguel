import { ArrowRight02Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { Link, createFileRoute } from '@tanstack/react-router'

import { GlassButton, GlassCard } from '@/components/liquid-glass'
import { AddToCalendar } from '@/components/site/add-to-calendar'
import { Countdown } from '@/components/site/countdown'
import { DraftMark } from '@/components/site/draft-mark'
import { Glow } from '@/components/site/glow'
import { Letters } from '@/components/site/letters'
import { Monogram } from '@/components/site/monogram'
import { venueById, wedding } from '@/content/wedding'
import { formatLongDate, formatShortDate, formatTime } from '@/lib/format'

export const Route = createFileRoute('/')({
  component: Home,
})

const { first, second } = wedding.couple

function Home() {
  return (
    <main className="pb-dock overflow-x-clip">
      <Hero />
      <Invitation />
      <Photo />
      <TheDay />
      <Closing />
    </main>
  )
}

/**
 * The first screen: the two drops meet, the names arrive out of the dark letter by letter, and
 * the countdown sits on a pane of glass over pools of candlelight. Plain DOM behind the glass
 * (gradients and text), because that is what the glass can see and bend.
 */
function Hero() {
  return (
    <section className="pt-safe pb-dock relative isolate flex min-h-svh flex-col px-6">
      <Glow light="ember" strength={0.5} className="-top-40 -right-48 -z-10 size-[34rem]" />
      <Glow light="wine" strength={0.7} className="top-[42%] -left-56 -z-10 size-[30rem]" />
      <Glow light="rose" strength={0.35} className="-right-32 bottom-0 -z-10 size-[26rem]" />

      <div className="relative flex min-h-12 items-center justify-center">
        <Monogram first={first} second={second} />
        <div className="absolute right-0">
          <DraftMark />
        </div>
      </div>

      <p className="enter mt-12 text-center text-eyebrow font-medium text-champagne uppercase [--after:600ms]">The wedding of</p>
      <h1 className="mt-4 text-center font-serif leading-[0.86] tracking-[-0.015em] text-ivory" style={{ fontSize: 'clamp(4.75rem, 24vw, 8.5rem)' }}>
        <Letters text={first} delay={800} className="block" />
        <span className="letter block py-1 text-[0.5em] leading-none text-rose italic" style={{ '--d': '1250ms' } as React.CSSProperties} aria-hidden>
          &amp;
        </span>
        <Letters text={second} delay={1400} className="block" />
      </h1>

      <div className="mt-8 flex flex-col items-center gap-3 text-center">
        <span aria-hidden className="draw h-px w-24 bg-gold/70 [--after:1900ms]" />
        <p className="enter text-lead text-ivory [--after:2000ms]">{formatLongDate(wedding.startsAt)}</p>
        <p className="enter -mt-2 text-ivory-soft [--after:2100ms]">{wedding.city}</p>
      </div>

      <div className="mt-auto flex flex-col gap-3 pt-10">
        <Countdown to={wedding.startsAt} className="enter [--after:2300ms]" />
        <GlassButton asChild size="lg" material="tinted" className="enter bg-champagne text-night [--after:2450ms]" icon={<HugeiconsIcon icon={ArrowRight02Icon} />}>
          <Link to="/rsvp" viewTransition>
            RSVP
          </Link>
        </GlassButton>
        <p className="enter text-center text-sm text-ivory-soft [--after:2550ms]">Kindly reply by {formatShortDate(wedding.rsvp.deadline)}</p>
      </div>
    </section>
  )
}

function Invitation() {
  return (
    <section className="reveal px-8 pt-24 pb-16 text-center">
      <p className="text-eyebrow font-medium text-champagne uppercase">Together with their families</p>
      <p className="mt-6 font-serif text-[2.6rem] leading-[1.05] text-ivory">
        {first} &amp; {second}
        <br />
        <em className="text-rose">invite you</em> to celebrate
        <br />
        their wedding
      </p>
      <span aria-hidden className="mx-auto mt-10 block h-12 w-px bg-linear-to-b from-gold/70 to-gold/0" />
    </section>
  )
}

/**
 * PLACEHOLDER: an engagement photo in an arch, the shape of a doorway, with a pane of glass
 * holding its caption. Until there is a photo, a warm gradient stands in: the glass bends it
 * the same way. Put the photo in public/ and an <img> in place of the gradient.
 */
function Photo() {
  return (
    <figure className="reveal relative isolate mx-6 overflow-hidden rounded-tl-[50%_37.5%] rounded-tr-[50%_37.5%] rounded-b-[2rem]">
      <div aria-hidden className="aspect-[3/4] w-full bg-[radial-gradient(120%_80%_at_30%_20%,#e8935c_0%,#b04a5e_38%,#4a1426_72%,#21131a_100%)]" />
      <figcaption className="absolute inset-x-4 bottom-4">
        <GlassCard tint={0.35} blur={6} className="rounded-[1.5rem] px-5 py-4 text-center">
          <p className="font-serif text-2xl text-ivory">[Your engagement photo]</p>
          <p className="mt-0.5 text-sm text-ivory-soft">[Where and when it was taken]</p>
        </GlassCard>
      </figcaption>
    </figure>
  )
}

function TheDay() {
  return (
    <section className="px-6 pt-24 pb-8">
      <div className="reveal text-center">
        <p className="text-eyebrow font-medium text-champagne uppercase">The day</p>
        <h2 className="mt-3 font-serif text-title text-ivory">{formatLongDate(wedding.startsAt)}</h2>
      </div>
      <ol className="reveal mt-10 flex flex-col">
        {wedding.schedule.map((item) => (
          <li key={item.id} className="grid grid-cols-[5.25rem_1fr] items-baseline gap-4 border-t border-ivory/10 py-5 last:border-b">
            <time dateTime={item.startsAt} className="font-serif text-[1.6rem] leading-none text-champagne">
              {formatTime(item.startsAt)}
            </time>
            <div>
              <p className="text-lead leading-tight text-ivory">{item.title}</p>
              <p className="mt-1 text-sm text-ivory-soft">{venueById(item.venueId)?.name}</p>
            </div>
          </li>
        ))}
      </ol>
      <div className="mt-8 flex flex-col items-center gap-4">
        <AddToCalendar />
        <Link to="/details" viewTransition className="py-2 text-sm text-ivory-soft underline decoration-gold/50 underline-offset-[6px]">
          Travel, attire and everything else
        </Link>
      </div>
    </section>
  )
}

function Closing() {
  return (
    <section className="relative isolate px-6 pt-20 pb-10 text-center">
      <Glow light="wine" strength={0.6} className="top-0 left-1/2 -z-10 size-[28rem] -translate-x-1/2" />
      <p className="reveal font-serif text-[3.25rem] leading-none text-ivory">
        Will you <em className="text-rose">join us?</em>
      </p>
      <div className="mt-8">
        <GlassButton asChild size="lg" material="tinted" className="w-full bg-champagne text-night" icon={<HugeiconsIcon icon={ArrowRight02Icon} />}>
          <Link to="/rsvp" viewTransition>
            Reply now
          </Link>
        </GlassButton>
      </div>
      <p className="mt-3 text-sm text-ivory-soft">Kindly reply by {formatLongDate(wedding.rsvp.deadline)}</p>

      <footer className="mt-20 flex flex-col items-center gap-2">
        <p className="font-serif text-4xl text-ivory">
          {first.charAt(0)}
          <em className="px-1 text-rose">&amp;</em>
          {second.charAt(0)}
        </p>
        <p className="text-eyebrow text-ivory-soft uppercase">{wedding.couple.hashtag}</p>
      </footer>
    </section>
  )
}
