import { ArrowRight02Icon, Location01Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { Link, createFileRoute } from '@tanstack/react-router'

import { GlassBadge, GlassButton } from '@/components/liquid-glass'
import {
  GlassAccordion,
  GlassAccordionClose,
  GlassAccordionContent,
  GlassAccordionItem,
  GlassAccordionList,
  GlassAccordionNext,
  GlassAccordionPrevious,
  GlassAccordionTrigger,
} from '@/components/liquid-glass/glass-accordion'
import { AddToCalendar } from '@/components/site/add-to-calendar'
import { Countdown } from '@/components/site/countdown'
import { DraftMark } from '@/components/site/draft-mark'
import { Monogram } from '@/components/site/monogram'
import { useMounted } from '@/components/site/use-mounted'
import { sortedUpdates } from '@/content/updates'
import { venueById, wedding } from '@/content/wedding'
import { formatLongDate, formatShortDate, formatTime } from '@/lib/format'
import { unseenUpdateIds } from '@/lib/seen'

export const Route = createFileRoute('/')({
  component: Home,
})

const { first, second } = wedding.couple

function Home() {
  return (
    <main className="pb-dock">
      <Hero />
      <TheDay />
      <OurStory />
      <Latest />
      <Footer />
    </main>
  )
}

/**
 * Golden hour: a sun going down behind a hill, drawn in flat shapes, with the names set large
 * over it. Everything here is plain DOM (colour, shapes, text) because that is what the glass
 * can see: the countdown card and the buttons bend this scene.
 */
function HeroScene() {
  return (
    <div aria-hidden className="absolute inset-0 -z-10 overflow-hidden">
      <span className="absolute -top-28 -right-36 size-[26rem] rounded-full bg-apricot" />
      <span className="absolute top-[38%] -left-16 size-40 rounded-full bg-blush" />
      <span className="absolute right-6 bottom-[30%] size-24 rounded-full bg-terracotta" />
      <span className="absolute -bottom-40 -left-24 h-[28rem] w-[36rem] rounded-[50%] bg-sage" />
      <span className="absolute -right-24 -bottom-52 h-[24rem] w-[30rem] rounded-[50%] bg-olive" />
    </div>
  )
}

function Hero() {
  return (
    <section className="pt-safe pb-dock relative isolate flex min-h-svh flex-col overflow-hidden px-5">
      <HeroScene />
      <div className="flex min-h-12 items-center justify-between">
        <Monogram first={first} second={second} />
        <DraftMark />
      </div>

      <p className="enter mt-9 text-eyebrow font-medium text-ink uppercase [--i:1]">We’re getting married</p>
      <h1 className="mt-2 font-serif leading-[0.8] tracking-[-0.02em] text-ink" style={{ fontSize: 'clamp(5.5rem, 29vw, 11rem)' }}>
        <span className="enter block [--i:2]">{first}</span>
        <span className="enter block pl-[18%] text-[0.62em] leading-[1.05] text-wine italic [--i:3]">&amp;</span>
        <span className="enter block text-right [--i:4]">{second}</span>
      </h1>

      <div className="enter mt-6 flex items-start justify-between gap-4 text-ink [--i:5]">
        <p className="text-lead font-medium">{formatLongDate(wedding.startsAt)}</p>
        <p className="text-right text-lead text-ink/80">{wedding.city}</p>
      </div>

      <div className="mt-auto flex flex-col gap-3 pt-10">
        <Countdown to={wedding.startsAt} className="enter [--i:6]" />
        <div className="enter flex gap-2 [--i:7]">
          <GlassButton asChild size="lg" material="tinted" className="flex-1 bg-wine text-paper" icon={<HugeiconsIcon icon={ArrowRight02Icon} />}>
            <Link to="/rsvp">RSVP</Link>
          </GlassButton>
          <GlassButton asChild size="lg" tint={0.35} className="flex-1">
            <Link to="/details">The details</Link>
          </GlassButton>
        </div>
        <p className="enter text-center text-sm font-medium text-paper [--i:8]">Kindly reply by {formatShortDate(wedding.rsvp.deadline)}</p>
      </div>
    </section>
  )
}

function SectionTitle({ eyebrow, children }: { eyebrow: string; children: React.ReactNode }) {
  return (
    <>
      <p className="text-eyebrow font-medium text-ink-soft uppercase">{eyebrow}</p>
      <h2 className="mt-2 font-serif text-title text-ink">{children}</h2>
    </>
  )
}

function TheDay() {
  return (
    <section className="px-5 pt-16 pb-8">
      <SectionTitle eyebrow="The day">{formatLongDate(wedding.startsAt)}</SectionTitle>
      <ol className="mt-8 flex flex-col">
        {wedding.schedule.map((item, i) => {
          const venue = venueById(item.venueId)
          return (
            <li key={item.id} className="grid grid-cols-[5.5rem_1fr] gap-4 border-t border-ink/10 py-5 last:border-b">
              <time dateTime={item.startsAt} className="font-serif text-2xl leading-none text-wine">
                {formatTime(item.startsAt)}
              </time>
              <div>
                <p className="text-lead leading-tight font-medium text-ink">{item.title}</p>
                {venue && (
                  <p className="mt-1 flex items-center gap-1.5 text-sm text-ink-soft">
                    <HugeiconsIcon icon={Location01Icon} className="size-4 shrink-0" />
                    {venue.name}
                  </p>
                )}
                {i === 0 && item.attire && <p className="mt-1 text-sm text-ink-soft">Attire: {item.attire}</p>}
              </div>
            </li>
          )
        })}
      </ol>
      <div className="mt-8 flex flex-wrap items-center gap-3">
        <AddToCalendar />
        <Link to="/details" className="px-2 py-3 text-sm font-medium text-wine underline-offset-4 hover:underline">
          All the details →
        </Link>
      </div>
    </section>
  )
}

/** PLACEHOLDER chapters: a short story, looked at one chapter at a time. */
const CHAPTERS = [
  { value: 'met', title: 'How we met', text: '[A few lines on how Miguel and Danica met.]' },
  { value: 'first-date', title: 'The first date', text: '[Where it was, and what happened.]' },
  { value: 'proposal', title: 'The proposal', text: '[The question, and the answer.]' },
  { value: 'next', title: 'What comes next', text: '[A line about the life ahead, or the day itself.]' },
]

/**
 * Our story: pills that each open into a card, over a section of colour the frosted glass can
 * bend (the accordion's glass needs something behind it: never a blank page).
 */
function OurStory() {
  return (
    <section className="px-5 py-8">
      <SectionTitle eyebrow="Our story">
        How we got <em className="text-terracotta">here</em>
      </SectionTitle>
      <GlassAccordion className="relative isolate mt-6 flex min-h-[26rem] items-center overflow-hidden rounded-[2rem] bg-wine px-5 py-8">
        <span aria-hidden className="absolute -top-16 -right-10 -z-10 size-56 rounded-full bg-terracotta" />
        <span aria-hidden className="absolute -bottom-20 -left-12 -z-10 size-60 rounded-full bg-apricot" />
        <span aria-hidden className="absolute top-1/2 right-10 -z-10 size-16 rounded-full bg-blush" />
        <GlassAccordionList aria-label="Our story" className="flex flex-col items-start gap-3">
          {CHAPTERS.map((chapter) => (
            <GlassAccordionItem key={chapter.value} value={chapter.value}>
              <GlassAccordionTrigger>{chapter.title}</GlassAccordionTrigger>
              <GlassAccordionContent>
                <p className="font-serif text-2xl leading-tight">{chapter.title}</p>
                <p className="mt-2">{chapter.text}</p>
              </GlassAccordionContent>
            </GlassAccordionItem>
          ))}
        </GlassAccordionList>
        <div className="absolute end-4 top-4 flex flex-col gap-3">
          <GlassAccordionClose aria-label="Close" />
          <GlassAccordionPrevious aria-label="Previous chapter" />
          <GlassAccordionNext aria-label="Next chapter" />
        </div>
      </GlassAccordion>
    </section>
  )
}

/** The newest update, with a "New" badge when this device hasn't seen it. */
function Latest() {
  const mounted = useMounted()
  const latest = sortedUpdates()[0]
  if (!latest) return null
  const fresh = mounted && unseenUpdateIds().has(latest.id)
  return (
    <section className="px-5 py-8">
      <SectionTitle eyebrow="Latest">From us</SectionTitle>
      <Link to="/updates" className="group relative mt-6 block rounded-[1.75rem] bg-paper-deep p-5 transition-transform duration-200 active:scale-[0.98]">
        <p className="text-eyebrow font-medium text-ink-soft uppercase">
          {latest.tag} · {formatShortDate(latest.publishedAt)}
        </p>
        <p className="mt-2 font-serif text-2xl leading-tight text-ink">{latest.title}</p>
        <p className="mt-2 line-clamp-2 text-ink-soft">{latest.body[0]}</p>
        <p className="mt-4 text-sm font-medium text-wine">All updates →</p>
        {fresh && <GlassBadge className="absolute -top-2.5 right-5 bg-terracotta text-paper">New</GlassBadge>}
      </Link>
    </section>
  )
}

function Footer() {
  return (
    <footer className="px-5 pt-12 pb-6 text-center">
      <p className="font-serif text-5xl text-ink">
        {first.charAt(0)}
        <em className="px-1 text-terracotta">&amp;</em>
        {second.charAt(0)}
      </p>
      <p className="mt-3 text-sm text-ink-soft">
        {formatLongDate(wedding.startsAt)} · {wedding.city}
      </p>
      <p className="mt-1 text-sm text-ink-soft">{wedding.couple.hashtag}</p>
    </footer>
  )
}
