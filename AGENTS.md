# Project guidelines

A static portfolio cut from paper: one flat colour and one black-and-white
cut-out per project, big scissor-cut letters, short pages.
[docs/CODEBASE.md](docs/CODEBASE.md) says which file does what,
[HUMANIZE-GUIDE.md](HUMANIZE-GUIDE.md) how texts are written. The reasons are
recorded in Polish: [decisions](docs/redesign-2026/DECYZJE.md),
[journal](docs/redesign-2026/DZIENNIK.md), [research](docs/redesign-2026/RESEARCH.md).

## Architecture

`build.cjs` puts `src/pages/` into `src/layouts/`, adds the styles and scripts
named in `site.config.cjs` and writes `dist/`. `src/data/` holds the project
list, the music and the cut letters. `npm run inspect -- --page <slug>` lists
what a page is made of, `--file <path>` which pages use a file.

`old/`, `archive/`, the loose HTML pages in the root, `REDESIGN-PLAN.md` and
`.claude/agent-team-*.md` are history. Pages still use media from
`old/public/assets/`, so do not move it.

## Add a project

1. `src/data/projects.json`: its place there is its place on the site. Fields
   that touch should differ in colour.
2. `site.config.cjs`: register the page with `layout: 'project'`.
3. `src/pages/<slug>.html`: a hero (title, figure, two or three sentences, one
   button) and a story (still, text, credits). Start from a similar page and
   tune it with the variables described in `src/css/project.css`.
4. Letters: `node scripts/make-letters.cjs "Name"`. In `{{title:…}}` a `/`
   starts a line and `~` breaks one inside a word.
5. Cut-out: `src/assets/cut/<slug>.webp` and a small `<slug>-s.webp`.
   Transparent, black and white, pale cut edge. A soft photo or render goes
   through `scripts/print-cutout.py`, which prints it with newspaper dots.
6. Link picture: `node scripts/make-og.cjs <slug>`.

## Design rules

- One field colour from `src/css/_tokens.css` and one black-and-white cut-out
  per project. Colour pictures appear only as film stills and film.
- Ink text on red, yellow and pink; paper text on blue, green and ink.
- A project takes two to two and a half windows, the home page exactly one.
- It is obvious what to press, and the button says what happens.
- Sound starts after a press, one thing at a time. Movement stops with reduced
  motion. Links, films and texts work without JavaScript.
- No logo walls, waveforms, small labels above headings, monospace, metadata
  split by middle dots, stats grids or tag pills.

## Safety

- The repository is public: no private data, contracts or keys.
- Never invent facts or credits.
- A push to `main` publishes the site. Work on a branch.
- At most 700 MB in total and 80 MB per file.
- Keep old addresses, redirects and `noindex` pages. Links to them exist.
- `dist/` and `layout-results/` are generated.
- The [CV](src/cv/README.md) and the [showreel](showreel/README.md) have their own rules.

## Checks

```sh
npm run dev          # live preview, http://127.0.0.1:4200
npm test             # a few seconds, no browser
npm run build
NODE_PATH=<folder>/node_modules npm run check:site   # needs Playwright
```

`check:site` opens every page in eight window sizes and presses what can be
pressed. Pull requests run all of it. If a check fails, fix the page, not the check.
