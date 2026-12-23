/** Writes the stored paper lettering into pages.
 *
 *   {{title:Not Today,/Darling!}}  a heading: readable text plus paper letters,
 *                                  "/" starts a new line, "~" one inside a word
 *                                  (Franken~stahl reads Frankenstahl). --w is the width of the
 *                                  widest line in letter heights and --n the number
 *                                  of lines, so CSS can fit the title to its field.
 *   {{snip:All projects}}          paper letters only; the caller supplies the text.
 *
 * Letter shapes come from scripts/make-letters.cjs. */
const path = require('node:path');
const fs = require('node:fs');

const LETTERS_SOURCE = 'src/data/letters.json';
const ROOT = path.join(__dirname, '..', '..');
const WORD_GAP = 0.2; // letter heights between words, matches .snips column-gap

function loadLetters(root = ROOT) {
  return JSON.parse(fs.readFileSync(path.join(root, LETTERS_SOURCE), 'utf8'));
}

function cutLine(line, letters) {
  let width = 0;
  const html = line.split(/\s+/).filter(Boolean).map((word, index) => {
    const cut = letters.words[word];
    if (!cut) throw new Error(`No paper lettering for "${word}". Run scripts/make-letters.cjs "${word}"`);
    const w = +(cut.w + 2).toFixed(1);
    width += w / letters.height + (index ? WORD_GAP : 0);
    return `<svg class="snip" viewBox="${+(cut.x - 1).toFixed(1)} ${letters.top} ${w} ${letters.height}" aria-hidden="true" focusable="false"><path d="${cut.d}"/></svg>`;
  }).join('');
  return { width, html: `<span class="snips__line">${html}</span>` };
}

function snipHtml(text, letters) {
  const lines = text.replace(/&amp;/g, '&').split(/[/~]/).map(line => cutLine(line.trim(), letters));
  const widest = Math.max(...lines.map(line => line.width));
  return `<span class="snips" aria-hidden="true" style="--w:${widest.toFixed(2)};--n:${lines.length}">${lines.map(line => line.html).join('')}</span>`;
}

function injectLettering(html, letters = loadLetters()) {
  return html
    .replace(/\{\{title:([^{}]+)\}\}/g, (_, text) => `<span class="vh">${text.replace(/~/g, '').replace(/\s*\/\s*/g, ' ')}</span>${snipHtml(text, letters)}`)
    .replace(/\{\{snip:([^{}]+)\}\}/g, (_, text) => snipHtml(text, letters));
}

module.exports = { LETTERS_SOURCE, loadLetters, snipHtml, injectLettering };
