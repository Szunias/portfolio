#!/usr/bin/env node
/**
 * Cuts the site's display lettering out of "paper".
 *
 * The big words on the site are not set in a font. Each word is traced from
 * Passion One Black (OFL, licence in src/assets/fonts/), its curves are reduced
 * to a few straight snips, the corners are nudged and every letter is tilted a
 * little. The result is stored as SVG paths in src/data/letters.json, and the
 * build writes it wherever a page says {{snip:Some words}}.
 *
 * Only needed after adding a word (the build names any word that is missing):
 *   npm install --prefix /tmp/letters opentype.js @fontsource/passion-one
 *   NODE_PATH=/tmp/letters/node_modules node scripts/make-letters.cjs "New words" ...
 *   NODE_PATH=... node scripts/make-letters.cjs --all     (recut every stored word)
 *
 * Words marked "hand": true were corrected by hand and are never recut.
 */
const fs = require('node:fs');
const path = require('node:path');

const OUT = path.join(__dirname, '..', 'src', 'data', 'letters.json');
const SIZE = 100;
const TILT = 2.4;      // degrees either way
const NUDGE = 0.7;     // corner jitter, units
const BASELINE = 1.3;  // baseline jitter, units
const TRACK = 1.6;     // extra space between letters
const TOP = -78;       // common vertical box, so words of any shape line up
const BOTTOM = 20;

function random(seed) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
}

function contours(commands) {
  const list = [];
  let current = null;
  let last = null;
  for (const c of commands) {
    if (c.type === 'M') { current = [[c.x, c.y]]; list.push(current); }
    else if (c.type === 'L') current.push([c.x, c.y]);
    else if (c.type === 'Q' || c.type === 'C') {
      const [x0, y0] = last;
      for (const t of [0.5, 1]) {
        const u = 1 - t;
        current.push(c.type === 'Q'
          ? [u * u * x0 + 2 * u * t * c.x1 + t * t * c.x, u * u * y0 + 2 * u * t * c.y1 + t * t * c.y]
          : [u ** 3 * x0 + 3 * u * u * t * c.x1 + 3 * u * t * t * c.x2 + t ** 3 * c.x,
            u ** 3 * y0 + 3 * u * u * t * c.y1 + 3 * u * t * t * c.y2 + t ** 3 * c.y]);
      }
    }
    if (c.type !== 'Z') last = [c.x, c.y];
  }
  return list;
}

function snip(points) {
  let length = 0;
  for (let i = 1; i < points.length; i++) length += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
  const shortest = Math.min(SIZE * 0.03, length / 14);
  const kept = [];
  for (const p of points) {
    const q = kept[kept.length - 1];
    if (!q || Math.hypot(p[0] - q[0], p[1] - q[1]) > shortest) kept.push(p);
  }
  const first = kept[0];
  const end = kept[kept.length - 1];
  if (kept.length > 3 && Math.hypot(first[0] - end[0], first[1] - end[1]) < shortest) kept.pop();
  return kept;
}

function cutWord(fonts, word) {
  const rand = random(word);
  const jitter = amount => (rand() - 0.5) * 2 * amount;
  let x = 0;
  let previous = null;
  let d = '';
  let left = Infinity;
  let right = -Infinity;
  for (const char of word) {
    const font = fonts.find(candidate => candidate.charToGlyphIndex(char) > 0);
    if (!font) throw new Error(`Passion One has no "${char}" (needed for "${word}")`);
    const scale = SIZE / font.unitsPerEm;
    const glyph = font.charToGlyph(char);
    if (previous?.font === font) x += font.getKerningValue(previous.glyph, glyph) * scale;
    previous = { font, glyph };
    const advance = glyph.advanceWidth * scale;
    const angle = jitter(TILT) * Math.PI / 180;
    const drop = jitter(BASELINE);
    const size = 1 + jitter(0.03);
    const cx = advance / 2;
    const cy = -SIZE * 0.35;
    for (const contour of contours(glyph.getPath(0, 0, SIZE).commands)) {
      const points = snip(contour).map(([px, py]) => {
        const dx = (px + jitter(NUDGE) - cx) * size;
        const dy = (py + jitter(NUDGE) - cy) * size;
        return [x + cx + dx * Math.cos(angle) - dy * Math.sin(angle), cy + drop + dx * Math.sin(angle) + dy * Math.cos(angle)];
      });
      if (points.length < 3) continue;
      for (const p of points) { left = Math.min(left, p[0]); right = Math.max(right, p[0]); }
      d += `M${points.map(p => p.map(n => +n.toFixed(1)).join(' ')).join('L')}Z`;
    }
    x += advance + TRACK;
  }
  return { x: +left.toFixed(1), w: +(right - left).toFixed(1), d };
}

function main() {
  const opentype = require('opentype.js');
  const fonts = ['latin', 'latin-ext'].map(set => {
    const file = require.resolve(`@fontsource/passion-one/files/passion-one-${set}-900-normal.woff`);
    return opentype.parse(new Uint8Array(fs.readFileSync(file)).buffer);
  });
  const data = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : { top: TOP, height: BOTTOM - TOP, words: {} };
  const args = process.argv.slice(2);
  const words = args.includes('--all') ? Object.keys(data.words) : [];
  for (const text of args.filter(a => a !== '--all')) words.push(...text.split(/\s+/).filter(Boolean));
  data.top = TOP;
  data.height = BOTTOM - TOP;
  for (const word of words) if (!data.words[word]?.hand) data.words[word] = cutWord(fonts, word);
  data.words = Object.fromEntries(Object.entries(data.words).sort(([a], [b]) => a.localeCompare(b)));
  fs.writeFileSync(OUT, `${JSON.stringify(data, null, 1)}\n`);
  console.log(`${words.length} words cut, ${Object.keys(data.words).length} stored`);
}

if (require.main === module) main();
module.exports = { cutWord };
