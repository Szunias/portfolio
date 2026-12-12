const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { browser, Element } = require('./helpers/browser-fixture.cjs');

const page = fs.readFileSync(path.join(__dirname, '../src/pages/index.html'), 'utf8');

function fixture() {
  const scope = new Element('section');
  const film = new Element('video', { class: 'hero__film' });
  const preview = new Element('video', { 'data-preview-video': '' });
  const launch = new Element('button', { 'data-showreel-play': '' });
  const close = new Element('button', { 'data-showreel-close': '' });
  const cues = [16, 68].map(at => new Element('button', { 'data-showreel-cue': at }));
  for (const media of [film, preview]) {
    media.readyState = 1;
    media.play = () => { media.paused = false; return Promise.resolve(); };
    media.pause = () => { media.paused = true; };
  }
  scope.append(film, preview, launch, close, ...cues);
  const env = browser({ '.hero': [scope] });
  for (const el of [launch, close, ...cues]) el.focus = () => { env.document.activeElement = el; };
  env.run('home-showreel.js');
  return { ...env, film, launch, close, cues };
}

test('showreel returns focus to the actual opener after Close, Esc or the film ending', async () => {
  const { close, cues, document, film, launch } = fixture();
  await cues[0].emit('click');
  assert.equal(document.activeElement, close);
  assert.equal(film.currentTime, 16);
  await close.emit('click');
  assert.equal(document.activeElement, cues[0]);

  await cues[1].emit('click');
  assert.equal(film.currentTime, 68);
  await document.emit('keydown', { key: 'Escape' });
  assert.equal(document.activeElement, cues[1]);

  await launch.emit('click');
  await film.emit('ended');
  assert.equal(document.activeElement, launch);
});

test('homepage chapter controls match the delivered edit and precede the work link', () => {
  const launch = page.indexOf('data-showreel-play');
  const work = page.indexOf('class="hero__work-link" href="#work"');
  assert.ok(launch >= 0 && launch < work);
  const { cutBoundaries } = require('../showreel/editions/editorial-v2/output/validation.json');
  const at = segment => cutBoundaries.find(cut => cut.segment === segment).time;
  const cues = [...page.slice(launch, work).matchAll(/data-showreel-cue="([0-9.]+)"/g)];
  assert.deepEqual(cues.map(match => Number(match[1])), [0, at('transientica'), at('akantilado-sequence')]);
});

test('each featured card has a concise name using its own visible title and action', () => {
  const cards = [...page.matchAll(/<li><div class="wcard [^"]*">([\s\S]*?)<\/div><\/li>/g)].map(([, body]) => {
    const link = body.match(/<a class="prow--featured" href="([a-z0-9-]+)\.html"([^>]*)>([\s\S]*?)<\/a>/);
    assert.ok(link);
    assert.doesNotMatch(link[3], /<p\b/, 'Keep project descriptions outside the action label');
    return [link[0], link[1], link[2], body];
  });
  assert.deepEqual(cards.map(([, slug]) => slug), [
    'hushabye', 'shadowframes', 'xrlabs', 'frankenstahl', 'transientica', 'dark-side-approaching', 'nottoday', 'ai-audio-research',
  ]);
  assert.doesNotMatch(page.match(/<details class="earlier-work">[\s\S]*?<\/details>/)[0], /dark-side-approaching\.html/);
  for (const [, slug, attrs, body] of cards) {
    assert.ok(attrs.includes(`aria-labelledby="card-${slug}-name card-${slug}-action"`), slug);
    assert.ok(body.includes(`id="card-${slug}-name"`), slug);
    const action = slug === 'frankenstahl' ? 'Watch the film' : 'View case study';
    assert.ok(body.includes(`id="card-${slug}-action">${action}`), slug);
  }
});
