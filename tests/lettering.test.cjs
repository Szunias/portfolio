const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { loadLetters, injectLettering } = require('../scripts/build/lettering.cjs');
const { loadProjects } = require('../scripts/build/project-index.cjs');

const square = { x: 0, w: 96, d: 'M0 0L96 0L96 -70Z' }; // one letter height wide with its margin
const letters = { top: -78, height: 98,
  words: Object.fromEntries(['Not', 'Today,', 'Darling!', 'R&D', 'Franken', 'stahl'].map(word => [word, square])) };
const count = (html, piece) => html.split(piece).length - 1;

test('a title keeps its readable text and hides the paper letters', () => {
  const html = injectLettering('<h1>{{title:Not Today,/Darling!}}</h1>', letters);
  assert.ok(html.startsWith('<h1><span class="vh">Not Today, Darling!</span><span class="snips" aria-hidden="true"'), html);
  assert.equal(count(html, '<svg class="snip"'), 3);
  assert.equal(count(html, 'aria-hidden="true" focusable="false"'), 3);
});

test('"/" starts a new line; --n counts the lines and --w measures the widest one', () => {
  const html = injectLettering('{{title:Not Today, / Darling!}}', letters);
  assert.equal(count(html, 'class="snips__line"'), 2);
  assert.match(html, /style="--w:2\.20;--n:2"/); // two words of one letter height and the gap between them
  assert.match(html, /<span class="vh">Not Today, Darling!<\/span>/);
  assert.match(injectLettering('{{title:Not}}', letters), /style="--w:1\.00;--n:1"/);
});

test('"~" breaks a line inside a word that is still read as one word', () => {
  const html = injectLettering('{{title:Franken~stahl}}', letters);
  assert.match(html, /<span class="vh">Frankenstahl<\/span>/);
  assert.match(html, /--w:1\.00;--n:2"/);
  assert.equal(count(html, 'class="snips__line"'), 2);
});

test('letters without a title leave the readable text to the page', () => {
  const html = injectLettering('{{snip:Not Darling!}}', letters);
  assert.doesNotMatch(html, /class="vh"|Darling/);
  assert.equal(count(html, '<svg'), 2);
});

test('an escaped ampersand finds its letters and stays escaped in the text', () => {
  assert.match(injectLettering('{{title:R&amp;D}}', letters), /<span class="vh">R&amp;D<\/span>.*<svg/);
});

test('a missing word names itself and the command that cuts it', () => {
  assert.throws(() => injectLettering('{{title:Not Tomorrow}}', letters),
    { message: 'No paper lettering for "Tomorrow". Run scripts/make-letters.cjs "Tomorrow"' });
});

test('every word the site shows has been cut', () => {
  const stored = loadLetters().words;
  const pages = path.join(__dirname, '../src/pages');
  const texts = fs.readdirSync(pages).flatMap(file => (
    [...fs.readFileSync(path.join(pages, file), 'utf8').matchAll(/\{\{(?:title|snip):([^{}]+)\}\}/g)].map(match => match[1])
  )).concat(loadProjects().flatMap(project => [project.name, project.short || '']));
  const words = new Set(texts.flatMap(text => text.replace(/&amp;/g, '&').split(/[\s/~]+/).filter(Boolean)));
  const missing = [...words].filter(word => !stored[word]);
  assert.deepEqual(missing, [], `Run scripts/make-letters.cjs ${missing.map(word => `"${word}"`).join(' ')}`);
  for (const [word, cut] of Object.entries(stored)) {
    assert.ok(cut.w > 0 && /^M[-\d. LMZ]+Z$/.test(cut.d), `${word} has no shape`);
  }
});
