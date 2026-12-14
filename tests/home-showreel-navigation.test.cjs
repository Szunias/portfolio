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
  const { resolvedTimeline, delivery } = require('../showreel/editions/editorial-v3/output/render-report.json');
  const reel = delivery.path.replace('editions/editorial-v3/', '');
  const file = path.join(__dirname, '..', reel);
  const version = require('node:crypto').hash('sha256', fs.readFileSync(file)).slice(0, 8);
  assert.ok(page.includes('src="' + reel + '?v=' + version + '"'));
  const at = segment => resolvedTimeline.find(cut => cut.id === segment).timelineStart;
  const cues = [...page.slice(launch, work).matchAll(/data-showreel-cue="([0-9.]+)"/g)];
  assert.deepEqual(cues.map(match => Number(match[1])), [
    at('dsa-glass'), at('frankenstahl'), at('shadow-sequence'), at('transientica'), at('akantilado-sequence'),
  ]);
});

const rows = [...page.matchAll(/<li class="wcard [^"]+" data-kind="(\w+)"[^>]*>([\s\S]*?)<\/li>/g)]
  .map(([, group, body]) => ({ group, body, slug: body.match(/href="([a-z0-9-]+)\.html"/)[1] }));

test('the first three projects lead the portfolio and the complete Next sequence', () => {
  assert.deepEqual(rows.slice(0, 3).map(row => row.slug), ['dark-side-approaching', 'hushabye', 'frankenstahl']);
  assert.equal(new Set(rows.map(row => row.slug)).size, 19);
  rows.forEach(({slug}, i) => {
    const source = fs.readFileSync(path.join(__dirname, '../src/pages', slug + '.html'), 'utf8');
    assert.ok(source.includes('href="/#all">All projects</a>'), slug);
    assert.equal(source.match(/next-project-btn" href="([^"]+)\.html"/)[1], rows[(i+1) % rows.length].slug);
  });
});

test('each project has a native title and category label and a separate description', () => {
  for (const { body, slug } of rows) {
    const action = body.match(/<a [^>]+>[\s\S]*?<\/a>/)[0];
    assert.match(action, /class="wcard__name">[^<]+</);
    assert.match(action, /class="wcard__kind">[^<]+</);
    assert.doesNotMatch(action, /aria-label|<p\b/);
    assert.ok(action.includes('aria-describedby="note-' + slug + '"'));
    assert.ok(body.includes('<p id="note-' + slug + '"'));
  }
});

for (const [group, count] of [['games',10],['film',6],['tools',3]]) {
  test(group + ' filter has an independent set of projects', () => {
    assert.equal(rows.filter(row => row.group === group).length, count);
    assert.ok(page.includes('data-filter="' + group + '"'));
  });
}
