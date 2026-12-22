# Codebase map

## From source to a page

`site.config.cjs` is the route registry. Each entry explicitly lists a layout,
ordered CSS and JavaScript files, and metadata. There is no later pass that
silently appends assets. A `noindex` entry is still built and accessible; it is
not a private page. Review variants retain their existing URLs.

The build combines `src/pages/<slug>.html` with `src/layouts/<layout>.html` and
shared partials. It emits HTML plus content-hashed CSS and JS under `dist/assets/`.
CSS is conservatively compressed; JavaScript is syntax-checked and concatenated
without rewriting its contents. Browser scripts are classic scripts, not ES modules.

`npm run inspect` prints the complete route-to-file map from configuration,
including shared partials, catalog data and all CSS in loading order. It reports
missing inputs and unregistered page, layout, partial, data, CSS and JS sources.

```sh
npm run inspect -- --page music
npm run inspect -- --file src/js/music-player.js
npm run inspect -- --file src/partials/player-bar.html
node scripts/inspect-site.cjs --json
```

`--page` accepts a slug or route; `--file` finds every configured owner of a
repository-relative source path. They are mutually exclusive and can each be
combined with `--json`. Use `node` directly when another tool parses stdout.
JSON has `schemaVersion`, `routes`, `files`, `unregistered`, `missing` and `query`.
Only `routes` is filtered; the reverse index and diagnostics cover the whole site.
This maps entry inputs, not media references discovered by the full build.

## Layouts and partials

| File under `src/` | Responsibility |
| --- | --- |
| `layouts/home.html` | Homepage shell, `home-page` body class and no-JavaScript showreel fallback. |
| `layouts/page.html` | General content shell, including contact pages. |
| `layouts/project.html` | Project content and shared page chrome. |
| `layouts/music.html` | Music content and the shared player bar. |
| `layouts/error.html` | 404 shell. |
| `partials/head.html` | Document metadata, security policy, icons and asset placeholders. |
| `partials/site-header.html` | Main navigation. |
| `partials/colophon.html` | Footer and local-time display. |
| `partials/player-bar.html` | Music controls and the single `[data-music-audio]` element. |

Page HTML should contain content, not a second document shell. Build placeholders
are resolved by `build.cjs`; unresolved placeholders fail validation.

## CSS ownership and order

All templated pages load `_fonts.css`, `_tokens.css`, then `_chrome.css`.
The files in the page's `css` array follow in exactly that order.

- `_fonts.css` registers local fonts; `_tokens.css` defines shared values and
  foundational rules; `_chrome.css` owns the header and footer.
- `portfolio.css` applies the current public theme and shared motion styles.
  Review variants keep their own configured styles. An override belongs to the
  component's owner unless it is intentionally part of the shared theme.
- `home.css` owns the filterable project list, its preview stage and category transitions, music, the about and contact closing band, plus the 404
  content. `home-hero.css` owns the opening: the role
  statement over the silent loop, the player and the frames that choose what it
  plays. It also sets the homepage to one typeface and the shared header to black.
  Homepage order is `home`, `portfolio`, `home-hero`.
- `cine.css` styles the public project pages.
- `feature.css` is the shared project layout: a title beside a large picture that
  becomes the player, one heading and button style in Archivo, body text in
  Inter, and a 12-column grid whose media can bleed off either edge. Sections
  sit on the plain page, without tinted bands. Below 900 px the title comes
  before the picture. Add `ft-hero--object` when the picture is an object from
  the project (HUSHABYE's monitor, the Shadow Frames print, the Dark Side
  porthole, Mówik's key, the Pause & Deserve pause sign); other pictures get no
  decorative frame. A page opts in with `feature` in its `css` list (after
  `portfolio`) and `class="ft <slug>"` on its article; its own stylesheet then
  sets only `--ft-accent` on `:root` and its motif. The accent colours
  play marks, timestamps and data, not buttons. The block list and tokens are
  documented at the top of the file.
- Every other project page also owns a stylesheet named after its slug
  (`shadowframes.css`, `ray.css` and so on). It holds that page's motif and
  overrides colour tokens for that page only; `cine.css` and `portfolio.css`
  stay the shared base.
- `music.css` owns the library (the published list of finished tracks and sketch
  notebook, and the review pages' cover shelf) and the player. `music-stage.css`
  owns the listening stage: the turntable and selected tracks of `music.html` and the cover
  stage of the retired music-alt review page.
- `contact.css`, `contact-time.css` and `contact-wind.css` compose the public
  contact page.

Keep component selectors scoped. Do not append a second historical version of
the same component at the end of another file. Test responsive changes at 320 px,
an intermediate width and desktop, including long titles and player controls.

## JavaScript ownership

| File under `src/js/` | Responsibility |
| --- | --- |
| `home-showreel.js` | Homepage player: silent cover loop, launch button, frame selection, local or YouTube playback, close and focus restoration. |
| `home-transition.js` | Dims the opening's picture as it scrolls away and tells the player when it has left. |
| `image-viewer.js` | Original-image dialog, zoom and focus restoration on project screenshots; inside a `[data-image-group]` (the HUSHABYE house gallery) it adds Previous/Next buttons and the arrow keys, wrapping at the ends. |
| `project-previews.js` | Selected projects, full list, shareable category links and lazy, silent previews on hover or keyboard focus. |
| `copy-email.js` | Copies the visible address on the homepage and contact pages and marks the clicked button and the status with `data-copy-state` for 4 s. |
| `page-motion.js` | Header state on scroll. |
| `music-library.js` | Track dates, display names and labels; the published list of finished tracks and sketch notebook (`data-layout="spines"`), and the cover shelf and sketch ledger of the review pages. |
| `music-player.js` | Track selection and the display roles it fills (name, note, facts, film link), queue, transport, seek, volume, archive search, filters, stage artwork, lock-screen artwork and player state. |
| `music-visualizer.js` | The meter-bridge audio analyser and the level meter of the playing list row. |
| `contact-actions.js` | Contact-page actions and progressive enhancement. |
| `clock-face.js` | Shared Vienna time parts and UTC offset, the sun over Graz (altitude and phase of the day), hand transforms and SVG ticks for contact clocks. |
| `contact-clock.js` | Windable contact clock: daylight face, crown, caption (with the visitor's own clock), hold after release, ratchet click and interaction state. |
| `colophon-clock.js` | Time display in the shared footer. |
| `cine.js` | One-shot reveals for `[data-reveal]` (no page uses them at present). |
| `src/assets/tailwater/walk.mp4` | Tailwater walk with the sound captured from Wwise, played at 32 fps to match it. The project page uses `local-video.js`; the homepage player opens the same file. |
| `src/assets/dark-side-approaching/prologue.mp4` | Local prologue with a synchronised effects mix. It ends as the bedside monitors come into view. Its project page is unlisted (`noindex`) and kept for links from older copies of the CV. It uses `local-video.js` and also links to YouTube. |
| `local-video.js` | Local-video enhancement on configured project pages. |
| `video-facade.js` | Click-to-load YouTube embeds on the pages that configure it: the poster button is replaced by the player (`autoplay=1&rel=0&enablejsapi=1`), so a page script can pause it through postMessage. |
| `poster-loop.js` | Silent gameplay loops (`video[data-poster-loop]`): load once on screen, play while half visible, never under reduced motion, data saving or a hidden tab. Inside a YouTube facade's poster the facade click removes them; on feature pages a `button[data-loop-toggle]` (its `aria-controls` names the loop) pauses and resumes one and is hidden while loops may not run. |
| `frankenstahl.js` | Frankenstahl player, cues and waveform seeking. One silent film drives two independent REAPER walkthroughs, sound design and music. Solo playback follows its own timeline. Full mix keeps the last one. The checkbox only changes timeline visibility. Each cue menu stores the 24 fps cut points, track heights and screenshot calibration. One Web Audio source plays the selected soundtrack. The original film links keep native playback available without JavaScript. |
| `feature.js` | Feature pages (`.ft`, feature.css): every `a[data-ft-play]` (the hero's "Watch with sound" and the play-from cues) replaces the hero's silent loop in `[data-ft-stage]` with the full recording from its `href`, with native controls and sound, and plays it from `data-t`; a cue lower on the page scrolls the hero back into view. It coordinates the YouTube players on IFMC. |
| `prefetch.js` | Same-origin navigation prefetch. |
| `shadowframes.js` | Drives the ten-slot investigation board: the range input (native keyboard support) and its two buttons toggle .is-pinned on the photo slots, develop each newly pinned photo from black, and rewrite the aria-live ProgressiveAmbience stage/layers readout from a static Wwise stage table copied off SC_AMB_Progressive; the slots themselves are a pointer/touch shortcut only, staying aria-hidden. |
| `transientica.js` | Transientica: a button that jumps the 2025 prototype video straight to its live-demo timestamp. |
| `mowik.js` | Mówik: the cue table, which plays each built-in sound cue. |
| `ai-audio-research.js` | AI Audio Research: the sample table's play buttons, one sample at a time. |
| `sounddesign.js` | Two sound redesigns: the second stage (Baldur's Gate 3) turns into its clip in place, and only one clip plays at a time. |
| `ifmc.js` | Drives both IFMC score reels (play/pause, scrub, cues against a pre-measured loudness trace) and keeps the reels, the hero film (feature.js) and the second film (video-facade.js) from playing together. |
| `hushabye.js` | HUSHABYE: the CAM 1-6 switcher in the monitor section. Turns the no-JS grid of six camera views into one view chosen with six `aria-pressed` buttons (arrow keys move between them) and announces the camera through a polite live region. |
| `richter.js` | Richter: the main-theme player, which keeps the theme and the film from playing at once. |
| `ray.js` | Ray: the Credits theme play/pause button, which keeps the film and the theme from playing at once. |

Scripts use local scopes and DOM hooks. Keep their loading order in configuration
and preserve accessible markup when JavaScript is unavailable.

Each contact clock loads `clock-face.js` before its controller. The read-only
`PortfolioClockFace` lexical API owns only face/time helpers; controllers keep
all timers, audio and interaction state. The contact clocks observe live motion
preferences and keep one refresh timer.
The windable clock's sound is optional: Web Audio failures must not interrupt
pointer, keyboard or ARIA state. Temporary click nodes disconnect when finished.

Music has one explicit audio element in `player-bar.html`. `music-player.js` owns
it; `music-visualizer.js` observes it after player initialization. Do not replace
`window.Audio` or use a hidden global to exchange the player instance. Track data
is authored once in `src/data/music-tracks.json`. The `musicCatalog` setting
selects an artwork variant; `scripts/build/music-catalog.cjs` fills the page’s
`<!-- MUSIC_TRACKS -->` marker before the static index and media checks run.
The browser still reads `#trackData .track-card`. The `data-src-e` values encode
local media paths, not secrets. Catalog edits also update sitemap lastmod.

`default` serves music. No page uses `review` since the review layouts were
removed; it keeps gradient-only Electronic sketch and Miss You artwork. Overrides
may change artwork only; titles, dates and audio paths stay shared. Featured
selections and their order remain authored in each page.

A record's `title` is its key: selection, saved state and the lock screen use
it unchanged. The optional `name`, `note`, `about` (the stage sentence) and
`page` (the film page behind "Watch it with the film") are what the page,
player bar and sheet show. `art-kind` classifies the cover art as `genuine`,
`genuine?`, `ai?` or `ai`; music.html uses explicitly selected artwork (`data-still`) or verified `genuine` covers on the record label. The tram image for Breakbeat Inspiracja is generated artwork. Other tracks keep a printed stripe. The lock screen shows
one only when its kind starts with `genuine`, otherwise the track's gradient. Use
`npm run inspect -- --file src/data/music-tracks.json` to find all consumers.

Every music route loads `music-library.js` before `music-player.js`. Its explicit
`PortfolioMusicLibrary` API is a classic-script lexical binding, not a player
instance on `window`. It creates the existing library markup and formats track
metadata; selection, filtering and event handlers stay in the player. Keep this
order in `site.config.cjs`; the interaction tests execute each configured bundle.
See [browser maintenance notes](../src/js/README.md) for state and async boundaries.

The public pages and 404 use the graphite palette in `_tokens.css` (`data-theme="graphite"`).
`chromeTokens` in `build.cjs` sets the layout theme, browser colour scheme and theme colour together.
Project pages take the same background and ink from `feature.css`.
`feature.css` owns the shared print layout for the title and media. Each
project stylesheet sets its accent and builds the media frame.
For Music, `music-player.js` maps elapsed playback to the tonearm. CSS keeps
the label stationary and skips the arm travel with reduced motion enabled.

The homepage opens with a player: the role beside a loop, stacked below 900 px. A playing
film takes the whole stage. Its cover, `[data-preview-video]`, silently loops
`assets/frankenstahl/preview.mp4`. It observes reduced motion, data saving and page
visibility, and pauses while `.hero__film` plays. The launch button plays the first
frame. Each `a[data-clip]` under the stage names a recording in `href`, its starting
second in `data-t`, the project in `data-page` and one sentence in `data-note`. A
YouTube recording carries `data-yt`. Repeat `data-t` as `#t=` in a local `href`, so
the link works without JavaScript. The cover, `.hero__film`, the launch button and
the first frame must describe the same film. The showreel is the second frame. Its
`?v=` is the start of the file's SHA-256. Closing returns to the cover and focuses
the control that opened the film.

The opening scrolls away with the page. `home-transition.js` only dims its picture
on the way out, not with reduced motion, and tells the player when the opening has
left the screen, which pauses the thumbnail loop or closes the full player.

The music analyser sits next to Play and reads the
existing audio element. It draws only during playback while the bridge or the
playing row's level meter is visible, with reduced motion disabled; the public stage hides it at rest. Stopping the drawing loop must not interrupt audio output.

On the homepage, mark the leading project rows with `data-selected` to include them in the default selection.
Their order in `index.html` also sets the full list order. Keep the Next links in that order.
`#work` shows the selection and `#all` opens all projects. Without JavaScript all links remain visible.

Project-card videos use `[data-card-preview]` with a validated `data-src` path.
Only one runs at a time; its source loads on deliberate hover or keyboard focus.
Touch, reduced motion and data-saving preferences retain the still images.
Every homepage project link carries a `track-<slug>` class whose colour is copied
from that project's stylesheet. Update it when a project's palette changes.

## Build and validation

`build.cjs` owns orchestration, configuration/source validation, template and
bundle assembly, referenced asset discovery and support-file generation.
It clears per-run caches, builds in staging, validates, then publishes.
Focused helpers under `scripts/build/` own document transforms, HTML utilities,
source composition, filesystem publication, output validation and size budgets.
The [build ownership table and contracts](../scripts/AGENTS.md) identify each
module and the relevant tests; start there instead of searching the runner.

`site-inputs.cjs` shares CSS/partial composition and standalone-entry normalization
with the inspector. `browser-assets.cjs` owns the isolated CSS transform and
JavaScript syntax gate; `seo.cjs` generates and validates structured data;
`music-catalog.cjs` renders shared track data; `music-index.cjs` builds the static
track index; `source-paths.cjs` enforces source
containment. Deployment and Search Console checks remain in `docs/SEO.md`.

`tests/build-output.test.cjs` checks a deterministic mix of pages, markup
transforms, media placeholders and support files against pre-refactor output.
It also checks repeated builds and source-cache invalidation. It does not render
a browser or replace a full-site build. Publication rollback and the Windows
locked-directory fallback have separate tests in `tests/output-files.test.cjs`.

`npm run check` validates without replacing `dist/`. `npm run build` publishes
the validated output locally. Neither renders video nor downloads source media.
The deployment workflow requires both the tested build and the Chrome layout
and interaction checks to pass before publishing `main` to GitHub Pages.
Pull requests run the same checks without deploying.

`scripts/serve-dist.cjs` serves the built files on localhost, including byte ranges
for native media seeking, HEAD responses and the real 404 page. Tests exercise
those HTTP behaviors. It is a local development tool, not a deployment server.

`tests/browser-motion.test.cjs` uses the existing DOM/event doubles to cover
clock audio failures and live motion preferences. It runs with `npm test`.
The isolated Playwright workflow additionally runs `scripts/check-site-interactions.cjs`
after the homepage layout checks: every configured route at 320 px and desktop,
image loading, horizontal document overflow, script errors, project reveals and
contact-clock interactions and real Web Audio music playback with motion enabled.
`tests/music-visualizer.test.cjs` covers graph failures, drawing gates and context
resumption using deterministic audio doubles. Reports are saved under `layout-results/`.
These checks do not certify third-party embeds, all codecs or Safari/iOS behavior.

## Media and supporting tools

| Location | Purpose |
| --- | --- |
| `src/assets/` | Current website assets, including the compact showreel preview. |
| `old/public/assets/` | Images, audio, videos and other media retained from the earlier site. |
| `showreel/timeline.json` | Original edit. Each later edition has its own timeline. |
| `showreel/render.cjs` | Full renderer, mastering and media QA; documented in `showreel/README.md`. |
| `showreel/render-preview.cjs` | Retained large silent encodes and project-card previews. |
| `showreel/render-thumbnail.cjs` | Older preview thumbnail, derived from `src/assets/hero-motion.mp4`. |
| `showreel/render-web.cjs` | Current extended-cut website delivery. Also calls the home preview renderer. |
| `showreel/render-hero.cjs` | Twelve-second silent 1080p loop and poster from the three local HD sources. |
| `showreel/editions/editorial-v3/` | Current showreel edit, render report, poster and contact sheet. |
| `showreel/sources.json`, `fetch-sources.cjs` | Public media source manifest and restoration tool. |
| `scripts/build-fonts.py` | Offline font preparation. |
| `scripts/make-*-cover*.py`, `replace-ai-covers.py` | Manual artwork preparation, outside the website build. |

Media renderers and preparation scripts have their own external requirements;
the website build itself only needs Node. Some original source recordings are
local-only; the showreel guide explains what can be restored from public URLs.

Legacy application directories, archived designs, local experiments and QA
captures are separate from this pipeline. Their presence does not mean they
are built or deployed. Use the route registry and referenced asset checks to
determine what reaches the live site.
