# Public CV

Two one-page A4 versions with the same facts:

| Source | PDF in the repository root | For |
| --- | --- | --- |
| `cv.html` | `Igor_Szuniewicz_CV.pdf` | The designed CV, in the look of the site. The website links to this one. |
| `cv-plain.html` | `Igor_Szuniewicz_CV_plain.pdf` | One column without pictures, for job portals. |

The website build copies the designed PDF to the public download and its
compatibility URLs. It does not render either CV itself.

Generate both with Node.js 22+, Playwright with its Chromium, and Poppler
(`pdftotext`, `pdfinfo`, `pdffonts`):

```sh
node scripts/build-cv.cjs --out /tmp/cv
node scripts/build-cv.cjs
```

The first command writes candidates for review; the second replaces the public
PDFs, and only if both pass every check: one A4 page, tagged, with title, author
and language, every letter set in Poltawski Nowy and embedded, text that copies
in the order of the HTML with all its spaces, and a small file.

After an edit, look at the whole page at full size, at half size and in grey.
Change a fact in both sources. Facts must match the project pages. Dates are
explicit and must be reviewed, not advanced automatically.

How `cv.html` is put together:

- The big words are paper lettering, `{{snip:Word}}`, the same as on the site.
  A new word needs `scripts/make-letters.cjs` first. Under every word lies the
  real text in the colour of its ground, so it can be selected and searched.
- The portrait and the five project figures come straight from
  `src/assets/cut/`. When a figure there changes, run the script again and look at
  it on its scrap of paper. The script redraws them at 300 dpi with their shadow,
  which keeps the PDF near 1 MB.
- Places are cut words too: Brussels beside the job, Graz, Kortrijk and Kołobrzeg
  beside the studies. Their real names end right before the title. They are small,
  so their edges are trimmed to keep the slits in the letters open. Kołobrzeg is
  written into the page with its own ł, because the one in `letters.json` looks
  like a t at this size.
- The right column sits 0.2 mm lower than the left, and the real text under the
  headings is about as large as the letters above it. Without either, some text
  readers mix the two columns, and the script reports it.
- The page is full. If a text grows by a line, shorten another one.
- "2:29" is the length of the showreel, as on the home page. Change both together.
- The page itself is white, not the site's off-white, so that an office printer
  leaves it clean.

The script writes a creation date, so repeated builds are not byte-identical.

`portrait.png` is the photo by the Atomium from the earlier CV.
