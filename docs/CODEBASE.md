# Codebase map

## From source to page

`site.config.cjs` lists every page with its layout, styles, scripts and
descriptions, in loading order. `build.cjs` puts the page content into the
layout, fills the markers below, bundles and hashes CSS and JavaScript, copies
the media the pages refer to, validates the result and only then replaces `dist/`.

| Marker | Becomes |
| --- | --- |
| `{{title:Not Today,/Darling!}}` | Readable text and the paper letters. `/` starts a line, `~` breaks one inside a word. |
| `{{snip:All projects}}` | Only the letters. Readable text must stand beside them. |
| `{{FIELD}}`, `{{THEME_COLOR}}` | The colour of the page, from `projects.json` or `field` in the config. |
| `{{ROOT}}`, `{{SLUG}}`, `{{CURRENT_*}}` | Path to the root, page name, current menu entry. |
| `<!-- PROJECT_QUILT -->`, `<!-- NEXT_PROJECT -->` | The projects page and the "Next" strip, from `projects.json`. |
| `<!-- MUSIC_PICKS -->`, `<!-- MUSIC_RELEASES -->`, `<!-- MUSIC_SKETCHES -->` | The music lists, from `music-tracks.json`. |

`npm run inspect` prints this for every page and names sources nobody uses.
Media inside HTML and CSS is found by the build, not by the inspector.

## Data

| File in `src/data/` | Holds |
| --- | --- |
| `projects.json` | Order, name (`short` for tight places, `/` starts a line), field colour, kind and `did` (sound, music, code) of each project. |
| `music-tracks.json` | All tracks and the `picks` shown first. `src-e` is a file address in base64, which hides nothing. |
| `letters.json` | Letter shapes. Written by `scripts/make-letters.cjs`. A word marked `"hand": true` was corrected by hand and is left alone. |

## Styles

Every page loads `_fonts`, `_tokens`, `_chrome` and then its own files.

| File in `src/css/` | Styles |
| --- | --- |
| `_fonts.css` | Poltawski Nowy, served from this site. |
| `_tokens.css` | The seven colours, `.field--*`, text sizes. The only place with colour values. |
| `_chrome.css` | Reset, header, letters, figures, buttons, film window, "Next" strip, footer, move between pages. |
| `home.css` | The one-window home page and its slanted fields. |
| `projects.css` | The quilt of all projects. |
| `project.css` | Project pages: hero, still, story, credits. Each page tunes it with inline variables. |
| `tape.css` | Strips that play sound, and the player. |
| `music.css` | The music page. |
| `about.css` | About. |
| `contact.css` | Contact and the alarm clock. |
| `error.css` | The 404 page. |

## Scripts

Classic scripts, one bundle per page. Each looks for its own attribute and does
nothing without it.

| File in `src/js/` | Does |
| --- | --- |
| `paper.js` | Unfolds the pressed field into the next page. An ordinary link where browsers cannot. |
| `film.js` | Opens `a[data-film]` in a window, from its file or from YouTube (`data-youtube`), and quiets the tapes. |
| `tape.js` | One player for everything with `data-tape`. A list with `data-tapes="continue"` plays on. |
| `quilt.js` | The Sound, Music and Code views (`projects.html#music`) and the hand-cut seams. |
| `contact.js` | The clock with the time in Graz, and the copy button. |

## Checks

`npm test` covers the build, the preview server, texts, links and the browser
scripts in a small stand-in for a browser. `tests/build-output-baseline.json`
holds the hashes of a built miniature site. After an intended change of the
output, look at the difference and then run
`UPDATE_BASELINE=1 node --test tests/build-output.test.cjs`.

`npm run check:site` serves `dist/` to a real browser. It measures every page in
eight sizes (overflow, text size, contrast, text over figures, room to press,
height) and tries films, tapes, filters, focus, reduced motion and pages without
scripts. It needs Playwright, installed anywhere outside the repository:

```sh
npm install --prefix /tmp/browser playwright && /tmp/browser/node_modules/.bin/playwright install chromium
npm run build && NODE_PATH=/tmp/browser/node_modules npm run check:site
node scripts/check-site.cjs ray music      # only these pages
```

`PORTFOLIO_BROWSER=chrome` uses the installed Chrome. Pictures of failed pages
and `report.json` go to `layout-results/`. It does not test Safari, Firefox or
real phones.

Pull requests and `main` run both. `.github/workflows/deploy.yml` publishes only
when the build and `site-checks.yml` pass.

## Tools

| Command | For |
| --- | --- |
| `npm run dev` | `scripts/dev-server.cjs`: pages assembled from `src/` on every reload, http://127.0.0.1:4200. |
| `npm run preview` | `scripts/serve-dist.cjs`: the built site, http://127.0.0.1:4173. |
| `node scripts/make-letters.cjs "Words"` | Cuts new letters. |
| `node scripts/make-og.cjs [page …]` | Draws the 1200 × 630 link pictures in `src/assets/og/`. The one of the home page is a picture of `dist/`, so build first. |
| `node scripts/build-cv.cjs` | Makes the CV files. See [src/cv/README.md](../src/cv/README.md). |
| `npm run showreel:*` | The showreel. See [showreel/README.md](../showreel/README.md). |

The build modules are described in [scripts/AGENTS.md](../scripts/AGENTS.md).

## Media

Current media is in `src/assets/`, older media in `old/public/assets/` and the
repository root. Only files that a page refers to are published. The CV and two
Wwise recordings also keep their old addresses through `staticCopy`.
`noindex` pages are published too, they are only kept out of search engines.
