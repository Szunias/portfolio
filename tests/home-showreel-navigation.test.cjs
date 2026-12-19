const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { browser, Element } = require('./helpers/browser-fixture.cjs');

const page = fs.readFileSync(path.join(__dirname, '../src/pages/index.html'), 'utf8');
const { resolvedTimeline, delivery } = require('../showreel/editions/editorial-v3/output/render-report.json');
const chapterTimes = ['dsa-glass', 'frankenstahl', 'shadow-sequence', 'transientica', 'akantilado-sequence']
  .map(id => resolvedTimeline.find(cut => cut.id === id).timelineStart);

function fixture() {
  const scope = new Element('section');
  const cinema = new Element('div', { 'data-showreel': '' });
  const chapters = new Element('div', { class: 'hero-reel__chapters' });
  const film = new Element('video', { class: 'hero__film' });
  const preview = new Element('video', { 'data-preview-video': '' });
  const launch = new Element('button', { 'data-showreel-play': '' });
  const close = new Element('button', { 'data-showreel-close': '' });
  const cues = chapterTimes.map(at => new Element('button', { 'data-showreel-cue': at }));
  for (const media of [film, preview]) {
    media.readyState = 1;
    media.currentTime = 0;
    media.play = () => { media.paused = false; return Promise.resolve(); };
    media.pause = () => { media.paused = true; };
  }
  chapters.append(...cues);
  cinema.append(close, film, chapters);
  scope.append(preview, launch, cinema);
  const env = browser({ '.hero': [scope] });
  for (const el of [launch, close, ...cues]) el.focus = () => { env.document.activeElement = el; };
  env.run('home-showreel.js');
  return { ...env, film, launch, close, cues };
}

test('chapter selection and playback keep exactly one current cue in the open showreel', async () => {
  const { cues, film, launch } = fixture();
  const current = () => cues.map(cue => cue.hasAttribute('aria-current'));
  await launch.emit('click');
  assert.deepEqual(current(), [true, false, false, false, false]);
  film.pause();
  await cues[3].emit('click');
  assert.equal(film.currentTime, chapterTimes[3]);
  assert.equal(film.paused, false);
  assert.deepEqual(current(), [false, false, false, true, false]);
  film.currentTime = chapterTimes[4];
  await film.emit('timeupdate');
  assert.deepEqual(current(), [false, false, false, false, true]);
});

test('Close, Escape and the end of the showreel return focus to Play after chapter navigation', async () => {
  const { close, cues, document, film, launch } = fixture();
  await launch.emit('click');
  assert.equal(document.activeElement, close);
  cues[1].focus();
  await cues[1].emit('click');
  assert.equal(film.currentTime, chapterTimes[1]);
  await close.emit('click');
  assert.equal(document.activeElement, launch);
  assert.equal(film.paused, true);

  await launch.emit('click');
  cues[2].focus();
  await cues[2].emit('click');
  assert.equal(film.currentTime, chapterTimes[2]);
  await document.emit('keydown', { key: 'Escape' });
  assert.equal(document.activeElement, launch);
  assert.equal(film.paused, true);

  await launch.emit('click');
  cues[4].focus();
  await cues[4].emit('click');
  await film.emit('ended');
  assert.equal(document.activeElement, launch);
});

test('Play precedes the work link and the timeline follows the film with the delivered chapter times', () => {
  const launch = page.indexOf('data-showreel-play');
  const work = page.indexOf('class="hero__work-link" href="#work"');
  assert.ok(launch >= 0 && launch < work);
  const reel = delivery.path.replace('editions/editorial-v3/', '');
  const file = path.join(__dirname, '..', reel);
  const version = require('node:crypto').hash('sha256', fs.readFileSync(file)).slice(0, 8);
  const player = page.search(/\sdata-showreel(?=[\s>])/);
  const source = page.indexOf('src="' + reel + '?v=' + version + '"');
  const filmEnd = page.indexOf('</video>', source);
  const timeline = page.indexOf('hero-reel__chapters');
  const heroEnd = page.indexOf('</section>', player);
  assert.ok(player >= 0 && player < source && source < filmEnd && filmEnd < timeline && timeline < heroEnd);
  const cues = [...page.matchAll(/data-showreel-cue="([0-9.]+)"/g)];
  assert.ok(cues.every(match => timeline < match.index && match.index < heroEnd));
  assert.deepEqual(cues.map(match => Number(match[1])), chapterTimes);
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
