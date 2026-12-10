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

test('homepage puts the work link between the player launcher and the chapter list in reading order', () => {
  const order = ['data-showreel-play', 'class="hero__work-link" href="#work"', 'id="reel-cues-title"'];
  const offsets = order.map(part => page.indexOf(part));
  assert.ok(offsets[0] >= 0 && offsets[0] < offsets[1] && offsets[1] < offsets[2]);
});

test('each featured card has a concise name using its own visible title and action', () => {
  const cards = [...page.matchAll(/<li><a class="wcard [^"]*prow--featured[^"]*" href="([a-z0-9-]+)\.html"([^>]*)>([\s\S]*?)<\/a><\/li>/g)];
  assert.deepEqual(cards.map(([, slug]) => slug), [
    'hushabye', 'shadowframes', 'dark-side-approaching', 'nottoday', 'transientica', 'ai-audio-research', 'xrlabs',
  ]);
  assert.doesNotMatch(page.match(/<details class="earlier-work">[\s\S]*?<\/details>/)[0], /dark-side-approaching\.html/);
  for (const [, slug, attrs, body] of cards) {
    assert.ok(attrs.includes(`aria-labelledby="card-${slug}-name card-${slug}-action"`), slug);
    assert.ok(body.includes(`id="card-${slug}-name"`), slug);
    assert.ok(body.includes(`id="card-${slug}-action">View case study`), slug);
  }
});
