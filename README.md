# Igor Szuniewicz, portfolio

The website of a sound designer and composer:
[igorszuniewicz.com](https://igorszuniewicz.com). Plain HTML, CSS and JavaScript,
put together by a small build without npm packages and published on GitHub Pages.

## Work on it

Node.js 22 or newer is enough. There is nothing to install.

```sh
npm run dev       # live preview from the sources, http://127.0.0.1:4200
npm test          # tests, a few seconds
npm run build     # checks everything and writes dist/
npm run preview   # serves dist/, http://127.0.0.1:4173
```

`npm run check` builds without replacing `dist/`. `npm run inspect` shows which
files each page uses. `npm run check:site` opens the built site in a real
browser; it needs Playwright, as [the codebase map](docs/CODEBASE.md#checks) explains.

## Where things are

| To change | Look in |
| --- | --- |
| A page | `src/pages/<name>.html` |
| Order, colour and name of the projects | `src/data/projects.json` |
| Titles, descriptions and addresses | `site.config.cjs` |
| Music | `src/data/music-tracks.json` |
| Colours and type sizes | `src/css/_tokens.css` |
| Cut-outs | `src/assets/cut/` |
| Big paper letters | `node scripts/make-letters.cjs "New words"` |
| Pictures shown for links in chats | `node scripts/make-og.cjs <page>` |
| CV | [src/cv/README.md](src/cv/README.md) |
| Showreel | [showreel/README.md](showreel/README.md) |

[AGENTS.md](AGENTS.md) explains how to add a project and which design rules hold,
[HUMANIZE-GUIDE.md](HUMANIZE-GUIDE.md) how the texts are written, and
[docs/SEO.md](docs/SEO.md) what search engines see.

The 2026 redesign is documented in Polish: [journal](docs/redesign-2026/DZIENNIK.md),
[decisions](docs/redesign-2026/DECYZJE.md) and [research](docs/redesign-2026/RESEARCH.md).

`old/`, `archive/` and the loose HTML pages in the root are earlier versions and
studies. They are not part of the site, except for media that pages still use.
A push to `main` runs all checks and then publishes the site.
