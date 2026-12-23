# Build and tools

Adds to [../AGENTS.md](../AGENTS.md). The build needs Node.js 22 or newer and no
packages. The tools for letters, link pictures, CV and showreel have their own
needs and are not part of the build.

| Task | File |
| --- | --- |
| Pages, metadata, order of styles and scripts | `../site.config.cjs` |
| Order of the build, page assembly, finding media | `../build.cjs` |
| Which sources make up a page | `build/site-inputs.cjs` |
| Paper letters in pages | `build/lettering.cjs` |
| Quilt, field colours, "Next" strip | `build/project-index.cjs` |
| Music lists | `build/music-list.cjs` |
| Link safety, alt texts, SVG and iframe attributes | `build/document-transforms.cjs` |
| Reading attributes, entities and base64 in our own HTML | `build/html-utils.cjs` |
| CSS compression, JavaScript syntax check | `build/browser-assets.cjs` |
| Structured data | `build/seo.cjs` |
| Keeping sources inside the repository | `build/source-paths.cjs` |
| Copying, publishing, rolling back | `build/output-files.cjs` |
| Checks of the finished files, size limits | `build/output-validation.cjs`, `build/output-budget.cjs` |
| Which page uses which file | `site-map.cjs`, `inspect-site.cjs` |
| Previews | `dev-server.cjs` (live), `serve-dist.cjs` (built) |
| Browser check | `check-site.cjs` |
| Newspaper dots for soft cut-outs | `print-cutout.py` |

## Keep it this way

- The build works in a temporary folder, validates everything and then replaces
  `dist/`. A failed build leaves the old `dist/` alone. The fallback for locked
  folders on Windows copies assets first, pages after them, and removes old files last.
- Every run of `main()` starts with fresh sources. Importing a module does nothing by itself.
- Helpers get their folders as arguments. None of them relies on the current directory.
- Published media is what HTML, CSS, metadata or a page's `assets` list refer
  to. Addresses made up in the browser must be listed there. `staticCopy` wins
  over a file with the same path in `old/`.
- The HTML helpers understand the markup of this repository, not any HTML.
  Decode base64 as browsers do; `Buffer` is more lenient.
- The order of the document passes matters: a later one may read what an earlier one wrote.

## Tests

| Change | Tests in `tests/` |
| --- | --- |
| Assembly, publishing, limits | `build-boundaries`, `build-output`, `output-files`, `output-budget` |
| Projects, letters, music lists | `project-index`, `lettering`, `music-list` |
| Page texts | `copy` |
| Styles, scripts, base64 | `browser-assets`, `css-token-safety`, `browser-base64` |
| Behaviour of `src/js/` | `browser-pages`, `browser-player` |
| Metadata, redirects | `seo`, `public-seo`, `legacy-redirects` |
| Inspector, documents, leftovers | `site-map`, `site-map-scope`, `architecture` |
| Preview server | `preview-server`, `preview-security` |
| Showreel plan | `showreel-editorial` |
