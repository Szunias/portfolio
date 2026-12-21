const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { browser, Element } = require('./helpers/browser-fixture.cjs');

const page = fs.readFileSync(path.join(__dirname, '../src/pages/index.html'), 'utf8');
const { delivery } = require('../showreel/editions/editorial-v3/output/render-report.json');
const clips = [...page.matchAll(/<a class="clip" href="([^"]+)" data-clip data-t="([\d.]+)"( data-yt="[^"]+")? data-page="([^"]+)"/g)]
  .map(([, href, at, yt, project]) => ({ href, at: Number(at), yt: !!yt, project }));

function fixture() {
  const scope = new Element('section');
  const cinema = new Element('div', { 'data-showreel': '' });
  const film = new Element('video', { class: 'hero__film' });
  const preview = new Element('video', { 'data-preview-video': '' });
  const launch = new Element('button', { 'data-showreel-play': '' });
  const close = new Element('button', { 'data-showreel-close': '' });
  const name = new Element('strong', { 'data-now-name': '' });
  const link = new Element('a', { 'data-now-link': '' });
  const frames = [
    { href: 'first.mp4', 'data-t': 0, 'data-page': 'first.html' },
    { href: 'second.mp4#t=58', 'data-t': 58, 'data-page': 'second.html' },
    { href: 'https://www.youtube.com/watch?v=abc', 'data-t': 0, 'data-yt': 'abc', 'data-page': '#all' },
  ].map((attributes, i) => {
    const clip = new Element('a', { 'data-clip': '', 'data-note': 'note', ...attributes });
    const title = new Element('span', { class: 'clip__name' });
    title.lastChild = { textContent: 'Clip ' + (i + 1) };
    clip.append(title);
    return clip;
  });
  for (const media of [film, preview]) {
    media.readyState = 1;
    media.currentTime = 0;
    media.play = () => { media.paused = false; return Promise.resolve(); };
    media.pause = () => { media.paused = true; };
  }
  cinema.append(film);
  scope.append(preview, launch, cinema, name, link, close, ...frames);
  const env = browser({ '.hero': [scope] });
  for (const el of [launch, close, ...frames]) el.focus = () => { env.document.activeElement = el; };
  env.run('home-showreel.js');
  return { ...env, film, launch, close, frames, cinema, name, link };
}

test('a frame plays its own recording from its own second and is the only one marked', async () => {
  const { film, frames, launch, name, link } = fixture();
  const current = () => frames.map(frame => frame.hasAttribute('aria-current'));
  await launch.emit('click');
  assert.equal(film.paused, false);
  assert.equal(film.src, undefined, 'The first film is already in the markup');
  assert.deepEqual(current(), [true, false, false]);
  await frames[1].emit('click');
  assert.equal(film.src, 'second.mp4');
  assert.equal(film.currentTime, 58);
  assert.equal(film.paused, false);
  assert.deepEqual(current(), [false, true, false]);
  assert.equal(name.textContent, 'Clip 2');
  assert.equal(link.href, 'second.html');
});

test('a YouTube frame replaces the film, and leaving it removes the embed', async () => {
  const { film, frames, cinema, close } = fixture();
  await frames[0].emit('click');
  await frames[2].emit('click');
  assert.equal(film.paused, true);
  assert.equal(film.hidden, true);
  assert.match(cinema.querySelector('iframe').src, /youtube-nocookie\.com\/embed\/abc\?/);
  await frames[1].emit('click');
  assert.equal(cinema.querySelector('iframe'), null);
  assert.equal(film.hidden, false);
  await frames[2].emit('click');
  await close.emit('click');
  assert.equal(cinema.querySelector('iframe'), null, 'Closing must stop the embed');
});

test('Close, Escape and the end of a film return to the cover and to the control that opened it', async () => {
  const { close, document, film, frames, launch, name } = fixture();
  await launch.emit('click');
  assert.equal(document.activeElement, close);
  await close.emit('click');
  assert.equal(document.activeElement, launch);
  assert.equal(film.paused, true);

  await frames[1].emit('click');
  await document.emit('keydown', { key: 'Escape' });
  assert.equal(document.activeElement, frames[1]);
  assert.equal(film.paused, true);
  assert.equal(name.textContent, 'Clip 1', 'The cover shows the first clip again');

  await launch.emit('click');
  assert.equal(film.src, 'first.mp4', 'Play always starts the film on the cover');
  assert.equal(film.currentTime, 0);
  await film.emit('ended');
  assert.equal(document.activeElement, launch);
});

test('a modified click leaves the frame an ordinary link', async () => {
  const { film, frames } = fixture();
  await frames[1].emit('click', { metaKey: true });
  assert.equal(film.src, undefined);
});

test('Frankenstahl opens the player and the showreel is the delivered render', () => {
  assert.equal(clips.length, 7);
  assert.deepEqual(clips[0], { href: 'assets/frankenstahl/frankenstahl.mp4', at: 0, yt: false, project: 'frankenstahl.html' });
  assert.match(page, /<video class="hero__film"[^>]*>\s*<source src="assets\/frankenstahl\/frankenstahl\.mp4"/);
  assert.match(page, /data-preview-video[^>]*>\s*<source src="assets\/frankenstahl\/preview\.mp4"/);
  const reel = delivery.path.replace('editions/editorial-v3/', '');
  const version = require('node:crypto').hash('sha256', fs.readFileSync(path.join(__dirname, '..', reel))).slice(0, 8);
  assert.equal(clips[1].href, reel + '?v=' + version);
  for (const { href, at, yt } of clips) assert.ok(yt || !at || href.endsWith('#t=' + at), href);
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
