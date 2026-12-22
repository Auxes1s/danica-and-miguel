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
- The link preview (`public/link-preview.jpg`, 1200×630, named in `__root.tsx`) is a picture of the
  hero: after changing the hero or the date, run `node scripts/link-preview.mjs <url of the site>`.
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
- `src/components/home/`: the homepage, in sections: `hero.tsx` (with `days-to-go.tsx`: the days
  left as a quiet line under `couple-in-lights.tsx`, the couple drawn in fairy lights under the
  date, hand in hand, on a string of the garland's lights, leaves and flowers that runs along the ground to the screen's edges, whose bulbs breathe like the garland's and who lean in and kiss when tapped), `save-the-date.tsx`, `our-story.tsx`, `word-cloud.tsx` (guests answer
  fun questions in a word: prompts in `wedding.words`, backends in `src/lib/words/`, like the RSVP's;
  each question is a tab and a row in `private.word_prompts`, and with more than three the tabs
  sit in rows of two, since four do not fit a phone's width in one row),
  `photo-strip.tsx`,
  `dress-code.tsx`, `the-place.tsx` and `closing.tsx`.
- `src/components/site/`: shared pieces:
  - the menu (`site-menu.tsx`): a "Menu" pill that opens a glass list of the pages: at the top
    right of every inner page, and on home beside the RSVP button at the foot of the hero (the
    top of the hero belongs to the fairy lights). Never pinned (see "Safari's bars").
  - accents: `fairy-lights.tsx` (`lit` lets a page switch its bulbs on one by one), `sprig.tsx`
    (greenery), `glow.tsx` (soft light)
  - `twine.tsx`: the photo strip's twine, pins, pegs and prints, shared with the RSVP's photo line;
    `use-pendulum.ts`: a print swinging on its peg as a damped pendulum (class `pegged`);
    `sparks.tsx`: a spray of warm sparks (the word cloud's)
  - motion: `letters.tsx` (letter-by-letter text)
  - `add-to-calendar.tsx`, `page-header.tsx`
- `src/components/rsvp/` and `src/lib/rsvp/`: the RSVP flow and its backends. The live site
  uses the `supabase` backend (the deploy workflow names the project); it calls two hardened
  RPC functions. The `demo` backend keeps replies on the guest's device and is what `pnpm dev`
  uses when the two `VITE_SUPABASE_*` variables are unset; its sample codes do not exist in
  the real database.
- `supabase/migrations/`: the database, in five files (word cloud, RSVP, photos, the word
  cloud's moderation, its fourth question), each applied to the Supabase project as written.
  The moderation file replaced the word cloud's two public functions and its header lists the
  owner's moves (hide, block, wipe, switch off): a later change to `words_list` or
  `words_submit` starts from that file, not from the first one. Tables live in schema `private`
  with row-level
  security on and no policies; the site may only call the named functions. Each file's header
  says how to do the day-to-day from the Supabase dashboard: add an invitation
  (`private.add_party`), export the guest list (`private.rsvp_guest_list`,
  `private.rsvp_invitations`), see and approve photos (`private.photo_list`). Real invitations
  and their codes never go in the repository: it is public. A change to the database is a new
  migration file, applied to the project and committed together.
- **The photo line** (`src/components/rsvp/photo-line.tsx`, `use-photo-line.ts`, `src/lib/photos/`):
  guests hang a photo of themselves with Danica, Miguel or both, as an optional step of the RSVP
  (`photo`, between the extras and the review), up to three per invitation. The step is a length
  of twine with unlit fairy lights and one print on a peg: tap the print to choose a photo, drag
  it to frame it in the print's 4:5 window, write a caption on the border (the guest's own words;
  never one made from their names), and the step's one button hangs it. The lights come on along
  the line with the upload's real progress, and the print swings once as it lands. The asks and
  their tabs are `wedding.rsvp.photoPrompts`. A switch, off by default, says the photo may show on
  the home page too. The confirmation shows the same stage at `#send-photos`, for a photo added
  later. Photos only: the browser shrinks what it can read to a JPEG (long edge 2048 px) plus a
  small framed copy for the print; a HEIC it can't read goes up as it is, without a preview.
  - Backends, switched like the RSVP's (`photosBackend()`). `demo`: nothing leaves the device.
    `supabase`, with the publishable key only: `rpc/photo_begin {p_code, p_caption, p_prompt,
    p_share, p_ext}` checks the code and the limits and returns `{id, photo, thumb}` (two paths);
    the two files are POSTed to the private bucket `wedding-photo` at those paths (never
    upserted); `rpc/photo_finish {p_code, p_id}` marks it hung. Guests can't list, read, replace
    or delete anything. Errors come back as `photos:<reason> <sentence for the guest>`.
  - This device remembers what it hung (`md:photos` in localStorage: caption and the small framed
    copy), which is how the review, the confirmation and the home page show a guest their own
    print again; the site never reads a guest's photo back from storage.
  - The home page's strip: a phone that remembers an RSVP code gets a sixth print, the guest's own
    photo or an empty one, "This one's yours", linking to `/rsvp#send-photos`. After it hangs the
    guest line: the small copies of the photos the couple chose to show (`rpc/photo_wall`, fetched
    once as the strip nears the screen, each through the bucket's authenticated address). Empty,
    it shows nothing.

## The theme (authoritative)

- **Main colours:** French Blue (#0072BB, the official colour) and ivory white.
- **Accents:** greenery and warm fairy lights.
- **Mood:** relaxed, minimalist, rustic, elegant but not overly formal.
- **Names:** always "Danica & Miguel", Danica first.
- **Tokens:** `--color-*` in `src/styles.css`, with hex copies in `src/lib/palette.ts`.
- **Fonts:** Instrument Serif for display, Geist for everything else.

## One look, on every page

The home page sets the look (a garden at dusk); the inner pages wear the same one.

- **The garden everywhere.** Every page hangs a string of fairy lights at its top: `PageHeader`
  hangs it on the inner pages (`lights={false}` where the page hangs its own, as the RSVP's
  scene does) and the 404 hangs its own. A list of events grows on the vine
  (`site/vine-rail.tsx`, the Details schedule): the home page's vine, drawn again.
- **Backdrops.** Four only: ivory paper (the page), linen paper (panels and cards), French Blue
  (dusk panels) and photographs. No pools of colour on paper. `Glow` is for light that has a
  source: behind a string of lights at dusk (hero, closing) or a moment (the kiss). Glass on a
  flat panel is `material="tinted"` with `bg-white`, or is given the garden to bend (lights,
  wildflowers, text).
- **Headings.** The title of a page or a section is French Blue, its italic word in ink (on
  French Blue: ivory, the italic in the warm glow). The name of a thing inside a section (an
  event, a venue, a post, a guest) is ink. Every eyebrow on paper is olive.
- **Text is ink, never black or grey.** The kit writes in Tailwind's neutral greys; `styles.css`
  maps those to ink and ink-soft (`@theme`), so the kit's files stay untouched.
- **Corners.** Panels `rounded-[2rem]`, cards and rows `rounded-3xl`, speech bubbles
  `rounded-[1.125rem]`; glass controls keep the kit's own.
- **Colours.** The `--color-*` tokens only, apart from drawn objects (bulbs, twine, pegs,
  prints) and the stand-ins for photographs.

## Rules

- **Phone first, any window.** Design at 390×844, then check 320×568, 844×390 (a phone on its
  side), 768×1024, 1024×768, 1440×900 and 1920×1080. The page must never scroll sideways:
  decorations hang past the edges on purpose, and `overflow-x: clip` contains them.
- **Layouts** (`styles.css`). Backdrops, lights and flowers run to the window's edges; what is read
  sits in `wrap` (page content) or `panel` (cards): one column on a phone, 44rem from `md` (48rem),
  66rem from `lg` (64rem), never wider. From `md` sections are side by side: a picture beside its
  words, the RSVP's question beside its answers. Lines of text stay under about 65 characters.
  - Variants for the shape of the window: `wide` (landscape with height to spare: the names on one
    line), `short` (a phone on its side: the hero in two columns), `tiny` (the smallest phones).
  - A string of lights across the page is a `Garland` (`fairy-lights.tsx`): more swags as the window
    widens (`MORE_LIGHTS`), never one stretched.
- **Touch and focus.** Everything a finger aims at is at least 44px tall, links inside sentences
  apart. The kit's smaller controls are grown from `styles.css`: `tap-tabs` on a `GlassTabs`,
  `tap-row` around a `Switch` or `Checkbox`. One focus ring everywhere, coloured by `--focus`: a
  French Blue panel sets it to ivory. Whatever is dragged also has a button (the RSVP's slide to
  send, framing a photo). Text at 200% must still fit: let rows wrap.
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
- **Nothing costs a frame at rest.** Whatever never stops (a `twinkle`) names both ends of its
  fade and is a box of its own (an HTML element, or a whole `<svg>`), never a shape inside an
  SVG: Safari redraws the whole drawing on every frame for a shape that fades inside it, which
  is why the fairy lights' bulbs are `<span>`s over the wire's drawing. A frame loop in script
  runs only while something is moving and stops when it settles (the prints, the journey's
  vine); the couple in the hero lean only when a visitor taps them, by a CSS turn.
- **Facts.** No invented facts: unknowns stay bracketed in `wedding.ts`.
- **Security.** The browser only ever holds Supabase's publishable key (the build refuses a
  secret one). No `dangerouslySetInnerHTML` with guest data.
