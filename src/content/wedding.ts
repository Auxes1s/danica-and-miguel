/**
 * Everything the site says about the wedding, in one place.
 *
 * WIREFRAME: apart from the couple's names, every fact below is a PLACEHOLDER. Unknown text is
 * written in [square brackets]; dates, the timezone and the deadline are marked PLACEHOLDER.
 * While `draft` is true the site says so on every page. Replace the values with the couple's
 * own, then set `draft` to false.
 */

export type Venue = {
  id: string
  name: string
  address: string
  /** Opens in Apple Maps on an iPhone and Google Maps elsewhere. */
  mapsQuery: string
  note?: string
}

export type ScheduleItem = {
  id: string
  /** ISO 8601 with the wedding's UTC offset. */
  startsAt: string
  title: string
  venueId: Venue['id']
  description: string
  attire?: string
}

export type Faq = { id: string; question: string; answer: string }

/** A chapter of the couple's story on the home page. */
export type Chapter = { id: string; when: string; title: string; body: string }

/** A frame in the home page's strip of engagement photos. */
export type Photo = { id: string; caption: string }

export const wedding = {
  /** True until every placeholder below is replaced. Shows a "Draft" mark on the site. */
  draft: true,

  couple: {
    // Danica first, always: "Danica & Miguel".
    first: 'Danica',
    second: 'Miguel',
    hashtag: '[#DanicaAndMiguel]',
  },

  /** The home page's story, oldest first: a few short chapters. PLACEHOLDERS, in your own words. */
  story: [
    { id: 'met', when: '[Year]', title: '[How we met]', body: '[Where you first met, and one thing you remember about that day.]' },
    { id: 'together', when: '[Year]', title: '[Our first adventure]', body: '[A trip, a first home, or the moment you knew you were a team.]' },
    { id: 'question', when: '[Year]', title: '[The question]', body: '[Where and how one of you asked, and what the other said.]' },
  ] satisfies Chapter[],

  /**
   * The home page's strip of engagement photos, in order. PLACEHOLDERS: until a photo is in, a
   * soft colour stands in for it. To add one, put it in public/ (about 800 px wide, under 200 KB)
   * and an <img> in place of the colour in components/home/photo-strip.tsx.
   */
  photos: [
    { id: 'one', caption: '[Caption]' },
    { id: 'two', caption: '[Caption]' },
    { id: 'three', caption: '[Caption]' },
    { id: 'four', caption: '[Caption]' },
    { id: 'five', caption: '[Caption]' },
  ] satisfies Photo[],

  /** The date is confirmed: Friday, July 9, 2027. The times are PLACEHOLDERS. */
  startsAt: '2027-07-09T16:00:00+08:00',
  endsAt: '2027-07-09T23:00:00+08:00',
  /** PLACEHOLDER: the wedding's own timezone. Every time on the site is shown in it. */
  timeZone: 'Asia/Manila',
  city: '[City, Province]',

  rsvp: {
    /** PLACEHOLDER: the last moment a reply (or a change to one) is accepted. */
    deadline: '2027-05-31T23:59:59+08:00',
    /** Who guests contact when their code doesn't work. */
    help: '[Text or email us: contact to be confirmed]',
    /**
     * Choices offered per attending guest. Keep these ids in step with `private.settings.meals`
     * in the Supabase migration: the database only accepts ids listed there. `null`: no meal question.
     */
    meals: [
      { value: 'meat', label: '[Meat course]' },
      { value: 'fish', label: '[Fish course]' },
      { value: 'vegetarian', label: '[Vegetarian course]' },
    ] as { value: string; label: string }[] | null,
    /** Same rule: these ids must match `private.settings.dietary`. */
    dietary: [
      { value: 'vegetarian', label: 'Vegetarian' },
      { value: 'vegan', label: 'Vegan' },
      { value: 'gluten-free', label: 'Gluten-free' },
      { value: 'dairy-free', label: 'Dairy-free' },
      { value: 'nut-allergy', label: 'Nut allergy' },
      { value: 'shellfish-allergy', label: 'Shellfish allergy' },
    ],
  },

  venues: [
    {
      id: 'ceremony',
      name: '[Ceremony venue]',
      address: '[Street, City]',
      mapsQuery: '[Ceremony venue, City]',
      note: '[Parking, entrance, or a landmark to look for]',
    },
    {
      id: 'reception',
      name: '[Reception venue]',
      address: '[Street, City]',
      mapsQuery: '[Reception venue, City]',
      note: '[How to get there from the ceremony]',
    },
  ] satisfies Venue[],

  /** PLACEHOLDER times: one line per moment of the day. */
  schedule: [
    {
      id: 'ceremony',
      startsAt: '2027-07-09T16:00:00+08:00',
      title: 'Ceremony',
      venueId: 'ceremony',
      description: '[What happens, and anything guests should know: arrive early, unplugged ceremony, …]',
      attire: '[Dress code]',
    },
    {
      id: 'cocktails',
      startsAt: '2027-07-09T17:30:00+08:00',
      title: 'Cocktail hour',
      venueId: 'reception',
      description: '[Drinks, music, photos]',
    },
    {
      id: 'reception',
      startsAt: '2027-07-09T19:00:00+08:00',
      title: 'Dinner & dancing',
      venueId: 'reception',
      description: '[Dinner, toasts, first dance, and the dance floor until late]',
    },
  ] satisfies ScheduleItem[],

  travel: {
    arriving: [
      { id: 'air', title: '[Nearest airport]', body: '[Distance and travel time to the venue]' },
      { id: 'road', title: '[By car]', body: '[Route, tolls, parking]' },
    ],
    stay: [
      { id: 'hotel-a', title: '[Hotel name]', body: '[Room block, rate, booking code, deadline]', href: '' },
      { id: 'hotel-b', title: '[Second option]', body: '[A cheaper or closer alternative]', href: '' },
    ],
    gettingAround: '[Shuttle times between hotel, ceremony and reception, or where to find a ride]',
  },

  attire: {
    code: '[Dress code]',
    description: '[One or two lines on what to wear: fabrics, shoes for grass or sand, the weather]',
    /** The wedding's colour is French Blue (confirmed); the shades around it are PLACEHOLDERS. */
    palette: [
      { name: 'French Blue', hex: '#0072bb' },
      { name: '[Shade]', hex: '#0a3d6e' },
      { name: '[Shade]', hex: '#8ec0ec' },
      { name: '[Shade]', hex: '#dfe7f3' },
      { name: '[Shade]', hex: '#f6f2ea' },
    ],
    avoid: '[Anything to avoid, for example white or ivory]',
  },

  registry: {
    note: '[A line about gifts: your presence is enough, a registry, or a wishing well]',
    links: [] as { label: string; href: string }[],
  },

  /** Questions guests usually ask; every answer is a placeholder. */
  faq: [
    { id: 'kids', question: 'Are children welcome?', answer: '[Answer to be confirmed]' },
    { id: 'plus-one', question: 'Can I bring a guest?', answer: '[Answer to be confirmed: your invitation lists everyone it includes]' },
    { id: 'arrive', question: 'What time should I arrive?', answer: '[Answer to be confirmed]' },
    { id: 'photos', question: 'Can I take photos during the ceremony?', answer: '[Answer to be confirmed]' },
    { id: 'parking', question: 'Is there parking?', answer: '[Answer to be confirmed]' },
    { id: 'weather', question: 'What if it rains?', answer: '[Answer to be confirmed]' },
  ] satisfies Faq[],
}

export const venueById = (id: string) => wedding.venues.find((v) => v.id === id)
