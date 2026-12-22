import { AirplaneTakeOff01Icon, Car01Icon, Hotel01Icon, Location01Icon, Navigation03Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { createFileRoute } from '@tanstack/react-router'
import { useState, type ReactNode } from 'react'

import { GlassButton, GlassCard, GlassTabs } from '@/components/liquid-glass'
import { GlassAccordion, GlassAccordionContent, GlassAccordionItem, GlassAccordionTrigger } from '@/components/liquid-glass/glass-accordion'
import { PageHeader } from '@/components/site/page-header'
import { useMounted } from '@/components/site/use-mounted'
import { VineRail } from '@/components/site/vine-rail'
import { WildflowerSprig } from '@/components/site/wildflower-sprig'
import { pageTitle, venueById, wedding } from '@/content/wedding'
import { formatDayMonth, formatTime } from '@/lib/format'
import { mapsUrl } from '@/lib/calendar'

export const Route = createFileRoute('/details')({
  head: () => ({ meta: [{ title: pageTitle('Details') }] }),
  component: Details,
})

const SECTIONS = [
  { value: 'schedule', label: 'Schedule' },
  { value: 'travel', label: 'Travel' },
  { value: 'attire', label: 'Attire' },
  { value: 'faq', label: 'FAQ' },
] as const
type Section = (typeof SECTIONS)[number]['value']

function Details() {
  const [section, setSection] = useState<Section>('schedule')
  return (
    <main className="pb-4 md:pb-16">
      <PageHeader eyebrow="The details" title="Everything you need" lead="When and where, how to get there, what to wear, and the answers to what guests usually ask." />
      {/* A segmented control: one view at a time, the selection travels as a lens. */}
      {/* In the page, not pinned: a pinned element near the top edge makes iOS 26 Safari paint a
          solid band behind the status bar. */}
      <div className="enter wrap mt-6 flex justify-center px-5 [--i:3] md:mt-10 md:justify-start md:px-0 short:mt-5">
        <GlassTabs
          aria-label="Section"
          size="lg"
          value={section}
          onValueChange={setSection}
          options={SECTIONS}
          highlightClassName="bg-white"
          className="tap-tabs !bg-ivory/90 shadow-[0_4px_14px_-6px_rgb(22_50_79/0.3)]"
        />
      </div>
      <div key={section} className="enter wrap px-5 pt-4 md:px-0 md:pt-10 short:pt-6">
        {section === 'schedule' && <Schedule />}
        {section === 'travel' && <Travel />}
        {section === 'attire' && <Attire />}
        {section === 'faq' && <Faq />}
      </div>
    </main>
  )
}

/** "Open in Maps": Apple Maps on an iPhone, Google Maps elsewhere (decided in the browser). */
function MapsButton({ query, label }: { query: string; label: string }) {
  const mounted = useMounted()
  return (
    <GlassButton asChild size="md" material="tinted" className="h-11! max-w-full px-[min(1.25rem,5vw)]! bg-french text-ivory" icon={<HugeiconsIcon icon={Navigation03Icon} />}>
      <a href={mounted ? mapsUrl(query) : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`} target="_blank" rel="noopener noreferrer" aria-label={`Directions to ${label}, in Maps`}>
        Directions
      </a>
    </GlassButton>
  )
}

/**
 * The day, always visible: content everyone needs is never hidden behind a press. The events hang
 * on the home page's vine, a leafy bud beside each one. Each venue stands beside its event from 48rem up.
 */
function Schedule() {
  return (
    <section aria-label="Schedule">
      <ol className="flex flex-col gap-8 pl-7">
        {wedding.schedule.map((item, i) => {
          const venue = venueById(item.venueId)
          return (
            <li key={item.id} className="relative md:grid md:grid-cols-[minmax(0,1fr)_18rem] md:items-center md:gap-x-10 md:py-3 lg:grid-cols-[minmax(0,1fr)_25rem]">
              <VineRail index={i} last={i === wedding.schedule.length - 1} />
              <div className="md:self-start">
                <p className="text-eyebrow font-medium text-olive uppercase">
                  {formatDayMonth(item.startsAt)} · <time dateTime={item.startsAt}>{formatTime(item.startsAt)}</time>
                </p>
                <h2 className="mt-1 font-serif text-3xl leading-tight text-ink">{item.title}</h2>
                <p className="mt-2 text-ink-soft">{item.description}</p>
                {item.attire && <p className="mt-2 text-sm font-medium text-ink">Attire: {item.attire}</p>}
              </div>
              {venue && (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-linen p-3 pl-4 md:mt-0 lg:p-5 lg:pl-6">
                  <div className="min-w-[min(100%,5.5rem)] flex-1">
                    <p className="flex items-start gap-1.5 font-medium text-ink">
                      <HugeiconsIcon icon={Location01Icon} className="mt-1 size-4 shrink-0" />
                      {venue.name}
                    </p>
                    <p className="mt-0.5 text-sm text-ink-soft">{venue.address}</p>
                  </div>
                  <MapsButton query={venue.mapsQuery} label={venue.name} />
                </div>
              )}
            </li>
          )
        })}
      </ol>
    </section>
  )
}

function InfoRow({ icon, title, children }: { icon: typeof Hotel01Icon; title: string; children: ReactNode }) {
  return (
    <div className="flex gap-4 border-t border-ink/10 py-5 first:border-t-0">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-linen text-french">
        <HugeiconsIcon icon={icon} className="size-5" />
      </span>
      <div className="min-w-0">
        <p className="font-medium text-ink">{title}</p>
        <div className="mt-1 text-ink-soft">{children}</div>
      </div>
    </div>
  )
}

function Travel() {
  const { travel, venues } = wedding
  return (
    <div className="flex flex-col gap-10 md:grid md:grid-cols-2 md:gap-x-12 lg:gap-x-20">
      <section aria-labelledby="t-venues" className="md:col-span-2">
        <h2 id="t-venues" className="font-serif text-title text-french">
          The venues
        </h2>
        <div className="mt-4 flex flex-col gap-3 md:grid md:grid-cols-2 md:gap-6">
          {venues.map((venue) => (
            <div key={venue.id} className="rounded-3xl bg-linen p-5 lg:p-8">
              <p className="font-serif text-2xl leading-tight text-ink">{venue.name}</p>
              <p className="mt-1 text-ink-soft">{venue.address}</p>
              {venue.note && <p className="mt-2 text-sm text-ink-soft">{venue.note}</p>}
              <div className="mt-4">
                <MapsButton query={venue.mapsQuery} label={venue.name} />
              </div>
            </div>
          ))}
        </div>
      </section>
      <section aria-labelledby="t-arrive">
        <h2 id="t-arrive" className="font-serif text-title text-french">
          Getting there
        </h2>
        <div className="mt-2">
          {travel.arriving.map((a) => (
            <InfoRow key={a.id} icon={a.id === 'air' ? AirplaneTakeOff01Icon : Car01Icon} title={a.title}>
              {a.body}
            </InfoRow>
          ))}
          <InfoRow icon={Navigation03Icon} title="Getting around">
            {travel.gettingAround}
          </InfoRow>
        </div>
      </section>
      <section aria-labelledby="t-stay">
        <h2 id="t-stay" className="font-serif text-title text-french">
          Where to stay
        </h2>
        <div className="mt-2">
          {travel.stay.map((s) => (
            <InfoRow key={s.id} icon={Hotel01Icon} title={s.title}>
              {s.body}
            </InfoRow>
          ))}
        </div>
      </section>
    </div>
  )
}

/** The palette guests are invited to wear, as discs of colour a card of glass floats over and bends. */
function Attire() {
  const { attire } = wedding
  return (
    <section aria-labelledby="a-code" className="md:grid md:grid-cols-2 md:grid-rows-[auto_1fr] md:gap-x-12 lg:gap-x-20">
      <div>
        <p className="text-eyebrow font-medium text-olive uppercase">Dress code</p>
        <h2 id="a-code" className="mt-1 font-serif text-display text-french">
          {attire.code}
        </h2>
        <p className="mt-3 text-lead text-ink-soft">{attire.description}</p>
      </div>

      <div className="relative isolate mt-8 h-80 md:col-start-2 md:row-span-2 md:row-start-1 md:mt-0 lg:h-[26rem] overflow-hidden rounded-[2rem] bg-linen">
        {attire.palette.map((c, i) => (
          <span
            key={i}
            aria-hidden
            className="absolute size-36 rounded-full lg:size-48"
            style={{ background: c.hex, left: `${[-8, 30, 62, 8, 48][i]}%`, top: `${[6, -10, 20, 52, 58][i]}%` }}
          />
        ))}
        <GlassCard className="absolute inset-x-5 bottom-5 rounded-[1.5rem] p-4">
          <p className="font-serif text-2xl leading-tight text-ink">Our colour is French Blue</p>
          <ul className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-sm text-ink-soft">
            {attire.palette.map((c, i) => (
              <li key={i} className="flex items-center gap-1.5">
                <span aria-hidden className="size-3 rounded-full" style={{ background: c.hex }} />
                {c.name}
              </li>
            ))}
          </ul>
        </GlassCard>
      </div>
      <p className="mt-4 text-sm text-ink-soft">
        <span className="font-medium text-ink">Please avoid:</span> {attire.avoid}
      </p>
    </section>
  )
}

/**
 * Questions and answers: a block of glass tiles that part to let one open, over linen with
 * wildflowers pressed under them (glass needs something to frost and bend; unflipped images,
 * which it can see).
 */
function Faq() {
  return (
    <section aria-labelledby="f-questions" className="md:grid md:grid-cols-[minmax(0,7fr)_minmax(0,4fr)] md:items-start md:gap-x-6 lg:gap-x-10">
      <h2 id="f-questions" className="sr-only">
        Questions
      </h2>
      <div className="relative isolate overflow-hidden rounded-[2rem] bg-linen px-3 py-6 lg:p-8">
        <WildflowerSprig width={112} className="-top-8 right-2 -z-10 opacity-70" />
        <WildflowerSprig width={96} className="-bottom-12 left-1 -z-10 opacity-60" />
        <GlassAccordion variant="tiles" className="w-full">
          {wedding.faq.map((item) => (
            <GlassAccordionItem key={item.id} value={item.id}>
              <GlassAccordionTrigger>{item.question}</GlassAccordionTrigger>
              <GlassAccordionContent>{item.answer}</GlassAccordionContent>
            </GlassAccordionItem>
          ))}
        </GlassAccordion>
      </div>
      <div className="mt-8 rounded-3xl bg-linen p-5 md:mt-0 lg:p-8">
        <h2 className="font-serif text-2xl text-ink">Gifts</h2>
        <p className="mt-1 text-ink-soft">{wedding.registry.note}</p>
      </div>
    </section>
  )
}
