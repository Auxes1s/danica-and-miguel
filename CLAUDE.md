# Danica & Miguel — wedding website

A mobile-first static site for Danica & Miguel's wedding, **Friday, July 9, 2027**: RSVP first,
then the details, then updates. Guests open it on their phones, so design and check at 390×844.

## Stack and commands

- TanStack Start (React 19, Vite 8, TypeScript) + Tailwind CSS v4, **prerendered to static HTML**
  (`dist/client`). There is no server at runtime.
- The Liquid Glass UI kit is vendored, byte for byte, in `src/components/liquid-glass/`. **Never
  edit those files.** Read `.claude/skills/liquid-glass/SKILL.md` before using a component, and
  its `references/components.md` for that component's props and examples.
- pnpm 9:
  - `pnpm dev`: http://localhost:3000, also reachable from a phone on the same Wi-Fi.
  - `pnpm build`: prerender, then `scripts/verify-static-build.mjs`.
  - `pnpm typecheck`
  - `pnpm kit:verify`: checks the kit still matches upstream.
- Screenshots: `node scripts/shot.mjs <url> <out.png> …` takes a phone-emulated Chrome
  screenshot in which the glass really draws. Options are in the file's header.
  `scripts/serve-static.mjs` serves a production build the way GitHub Pages does.
- Deploy: pushing `main` runs `.github/workflows/deploy.yml`, which publishes to GitHub Pages
  (https://auxes1s.github.io/danica-and-miguel/, a temporary domain). The base path and URL come
  from the Pages settings. Never hard-code the domain or `/danica-and-miguel/`. Commit and push
  only when asked: a push to `main` goes live.

## Where things are

- `src/content/wedding.ts`: every fact (names, date, venues, schedule, RSVP choices, FAQ,
  attire). Unknown facts are **[bracketed placeholders]**.
  Copy that states facts belongs here, never hard-coded in components.
- `src/content/updates.ts`: news posts.
- `src/routes/`:
  - `/`: home, the most important page
  - `/details`, `/rsvp`, `/updates`
  - `/404`: the shell GitHub Pages serves for unknown addresses
  A new page also goes in `PAGES` (`vite.config.ts`) and in `scripts/verify-static-build.mjs`.
- `src/components/home/`: the homepage, in sections: `hero.tsx` (with the faint background
  countdown, `days-to-go.tsx`), `save-the-date.tsx`, `our-story.tsx`, `word-cloud.tsx` (guests answer
  fun questions in a word: prompts in `wedding.words`, backends in `src/lib/words/`, like the RSVP's),
  `photo-strip.tsx`,
  `dress-code.tsx`, `the-place.tsx` and `closing.tsx`.
- `src/components/site/`: shared pieces:
  - the menu (`site-menu.tsx`): a "Menu" pill that opens a glass list of the pages: at the top
    right of every inner page, and on home beside the RSVP button at the foot of the hero (the
    top of the hero belongs to the fairy lights). Never pinned (see "Safari's bars").
  - accents: `fairy-lights.tsx`, `sprig.tsx` (greenery), `glow.tsx` (soft light)
  - `twine.tsx`: the photo strip's twine, pins, pegs and prints, shared with the RSVP's photo ask;
    `sparks.tsx`: a spray of warm sparks (the word cloud's, and the photo ask's "Sent")
  - motion: `letters.tsx` (letter-by-letter text)
  - `add-to-calendar.tsx`, `page-header.tsx`
- `src/components/rsvp/` and `src/lib/rsvp/`: the RSVP flow and its backends. The `demo` backend
  keeps replies on the guest's device and is in use. The `supabase` backend calls two
  hardened RPC functions; the Supabase project is not set up yet (deferred).
  `supabase/migrations/` holds the word cloud's tables and its two RPC functions.
- The RSVP confirmation invites guests to send photos to the couple's private album through a
  Dropbox File Request. Its upload link lives in `wedding.rsvp.photoRequestUrl`. Clear it to hide
  the card, or replace it with the link from a new request with a private destination folder.
  The card pegs an empty print captioned with the guests' first names ("Riley + us"); tapping
  "Sent" after Dropbox fills it, lights the string and writes the note from their reply under the
  print. Tabs on the card swap which photo is asked for (`wedding.rsvp.photoPrompts`; with one
  entry the tabs go). The site only remembers that tap, on the
  device (`photosSent` in `src/lib/rsvp`), never whether an upload landed. A phone that remembers an
  RSVP code also gets a sixth, empty print on the home page's twine, "This one's yours", linking to
  `/rsvp#send-photos`.

## The theme (authoritative)

- **Main colours:** French Blue (#0072BB, the official colour) and ivory white.
- **Accents:** greenery and warm fairy lights.
- **Mood:** relaxed, minimalist, rustic, elegant but not overly formal.
- **Names:** always "Danica & Miguel", Danica first.
- **Tokens:** `--color-*` in `src/styles.css`, with hex copies in `src/lib/palette.ts`.
- **Fonts:** Instrument Serif for display, Geist for everything else.

## Rules

- **Phone first.** Check every visual change with `scripts/shot.mjs` at 390×844. Desktop shows
  the same page as a centred 30rem column. The page must never scroll sideways: decorations hang
  past the edges on purpose, and `overflow-x: clip` contains them.
- **Safari's bars.** A section meant to reach the bottom of the screen on first load is sized
  with `lvh`, which runs under Safari's floating toolbar. Keep what must be seen within
  `100svh` minus about 1.5rem.
  The page scrolls under Safari's translucent bars: keep it that way. iOS 26 Safari paints a
  solid band behind its status bar or toolbar whenever a fixed or sticky element sits near that
  edge (even hidden or moved off screen), so nothing is pinned: no fixed or sticky bars, menus or
  buttons. No `theme-color`. The page background is ivory, except French Blue while the home
  hero is on screen (`data-top`), so a pull down past the top shows blue, not a white gap.
- **Hydration.** Every page is prerendered. Anything that depends on the clock, the URL's query,
  the device or localStorage renders only after mount (`useMounted`), or hydration breaks.
- **What the glass sees.** The glass paints what is behind it from the DOM: colours, linear and
  radial gradients, images, text, inline SVG, backdrop blur. It does not see CSS filters, masks,
  rotations, shadows, `::before`/`::after` or conic gradients. Build backdrops behind glass from
  what it sees.
- **Moving glass.** When a glass host moves by transform, call `followGlass(el)`. Never put
  scroll-driven reveals on blocks that contain glass. Fixed glass over a scrolling page re-paints
  every frame, so avoid it.
- **Motion.** CSS first: the `enter`, `letter`, `draw`, `reveal` and `twinkle` utilities in
  `styles.css`. Animate transform and opacity only, and fall back to opacity only under reduced
  motion. The RSVP's wave (`sweepPage`) is the app's one page turn.
- **Facts.** No invented facts: unknowns stay bracketed in `wedding.ts`.
- **Security.** The browser only ever holds Supabase's publishable key (the build refuses a
  secret one). No `dangerouslySetInnerHTML` with guest data.
