const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { injectMusicCatalog, renderMusicCatalog } = require('../scripts/build/music-catalog.cjs');
const { createSiteMap, selectRoutes } = require('../scripts/site-map.cjs');
const { buildFixture } = require('./helpers/build-fixture.cjs');
const config = require('../site.config.cjs');
const catalog = require('../src/data/music-tracks.json');

function sample() {
  return {
    tracks: [{ title: 'A < B & "C" $&', name: 'A <b> & "C"', note: 'Note & <i>it</i>', about: 'About "A" $1 & more',
      page: 'ray.html', artist: 'Artist', duration: '0:02', year: '2026-09-12',
      kind: 'release', 'src-e': btoa('assets/tone.wav'), thumb: 'assets/cover.webp', 'art-kind': 'genuine?', gradient: 'black' }],
    artworkVariants: { default: {}, review: { 'A < B & "C" $&': { thumb: null, gradient: 'gray' } } },
  };
}

test('catalog escaping preserves literal metadata and artwork-only variants', () => {
  const data = sample();
  const original = structuredClone(data);
  const normal = injectMusicCatalog('before\n<!-- MUSIC_TRACKS -->\nafter', data, 'default');
  assert.match(normal, /data-title="A &lt; B &amp; &quot;C&quot; \$&amp;"/);
  assert.match(normal, /data-name="A &lt;b&gt; &amp; &quot;C&quot;"/);
  assert.match(normal, /data-note="Note &amp; &lt;i&gt;it&lt;\/i&gt;"/);
  assert.match(normal, /data-about="About &quot;A&quot; \$1 &amp; more"/);
  assert.match(normal, /data-page="ray.html"/);
  assert.match(normal, /data-art-kind="genuine\?"/);
  assert.match(normal, /data-thumb="assets\/cover.webp"/);
  assert.ok(normal.endsWith('\nafter'));
  const review = renderMusicCatalog(data, 'review');
  assert.doesNotMatch(review, /data-thumb/);
  assert.match(review, /data-gradient="gray"/);
  assert.deepEqual(data, original, 'Rendering a review must not mutate the next page’s catalog');
});

test('all music pages consume shared data and preserve their explicit artwork variants', () => {
  const root = path.resolve(__dirname, '..');
  const map = createSiteMap(config, root);
  const routes = selectRoutes(map, { file: 'src/data/music-tracks.json' });
  const music = config.pages.filter(page => page.layout === 'music');
  assert.deepEqual(routes.map(route => route.slug), music.map(page => page.slug));
  for (const page of music) {
    const source = fs.readFileSync(path.join(root, 'src/pages', page.slug + '.html'), 'utf8');
    assert.doesNotMatch(source, /class="track-card"/, 'Track records must not be duplicated in page sources');
    const rendered = injectMusicCatalog(source, catalog, page.musicCatalog);
    assert.equal((rendered.match(/class="track-card"/g) || []).length, catalog.tracks.length);
    const before = source.match(/data-featured-track="[^"]*"/g);
    assert.deepEqual(rendered.match(/data-featured-track="[^"]*"/g), before);
  }
  const normal = renderMusicCatalog(catalog, 'default');
  const review = renderMusicCatalog(catalog, 'review');
  assert.match(normal, /data-thumb="[^"]*ElectronicSketch.webp"/);
  assert.match(normal, /data-thumb="[^"]*MissYouCover.webp"/);
  assert.doesNotMatch(review, /data-thumb="[^"]*(ElectronicSketch|MissYouCover).webp"/);
});

test('build expands the catalog before static indexing and media discovery, and rereads edits', t => {
  const f = buildFixture(t);
  const music = f.config.pages.find(page => page.slug === 'music');
  music.musicCatalog = 'default';
  const data = sample();
  f.write('src/data/music-tracks.json', JSON.stringify(data));
  f.write('src/assets/tone.wav', 'audio fixture');
  f.write('src/assets/cover.webp', 'image fixture');
  f.write('src/pages/music.html', '<h1>Music</h1><div id="musicLibrary"></div><div id="trackData" hidden><!-- MUSIC_TRACKS --></div>');
  f.build.main();
  const html = fs.readFileSync(path.join(f.root, 'dist/music.html'), 'utf8');
  assert.match(html, /<li>A &lt; B &amp; &quot;C&quot; \$&amp; \(2026\)<\/li>/);
  assert.ok(fs.existsSync(path.join(f.root, 'dist/assets/tone.wav')));
  assert.doesNotMatch(html, /MUSIC_TRACKS/);
  data.tracks[0].title = 'Edited track';
  f.write('src/data/music-tracks.json', JSON.stringify(data));
  f.build.main();
  assert.match(fs.readFileSync(path.join(f.root, 'dist/music.html'), 'utf8'), /<li>Edited track \(2026\)<\/li>/);
  fs.unlinkSync(path.join(f.root, 'src/assets/tone.wav'));
  assert.throws(() => f.build.main(), /Missing local asset|not found|ENOENT/);
});

test('catalog rejects duplicate titles, broken variants and misplaced markers', () => {
  const data = sample();
  assert.throws(() => renderMusicCatalog(data, 'typo'), /Unknown music catalog/);
  assert.throws(() => renderMusicCatalog(data, 'toString'), /Unknown music catalog/);
  assert.throws(() => injectMusicCatalog('no marker', data, 'default'), /exactly one/);
  assert.throws(() => injectMusicCatalog('<!-- MUSIC_TRACKS --><!-- MUSIC_TRACKS -->', data, 'default'), /exactly one/);
  data.tracks.push({ ...data.tracks[0] });
  assert.throws(() => renderMusicCatalog(data, 'default'), /Duplicate music catalog title/);
  data.tracks.pop();
  data.artworkVariants.review.Unknown = { thumb: null };
  assert.throws(() => renderMusicCatalog(data, 'review'), /unknown track/);
  delete data.artworkVariants.review.Unknown;
  data.artworkVariants.review[data.tracks[0].title].title = 'Different title';
  assert.throws(() => renderMusicCatalog(data, 'review'), /only change artwork/);
});

test('catalog accepts only known cover kinds and local film page links', () => {
  const kind = sample();
  kind.tracks[0]['art-kind'] = 'real';
  assert.throws(() => renderMusicCatalog(kind, 'default'), /art-kind/);
  const anchored = sample();
  anchored.tracks[0].page = 'ifmc.html#if-clap-title';
  assert.match(renderMusicCatalog(anchored, 'default'), /data-page="ifmc\.html#if-clap-title"/);
  for (const page of ['https://example.test/ray.html', '../ray.html', 'ray.html#', 'ray.html#a/b', 'ray.html?film', 'ray']) {
    const data = sample();
    data.tracks[0].page = page;
    assert.throws(() => renderMusicCatalog(data, 'default'), /local \.html page/, page);
  }
});

test('every cover in the catalogue is classified and every film link is a built page', () => {
  const slugs = new Set(config.pages.map(page => page.slug));
  for (const track of catalog.tracks) {
    if (track.art) assert.ok(track['art-kind'], `${track.title} needs an art-kind for the lock screen`);
    if (track.page) {
      const [file, fragment] = track.page.split('#');
      assert.ok(slugs.has(file.replace(/\.html$/, '')), `${track.title} links to an unregistered page`);
      if (fragment) {
        const html = fs.readFileSync(path.join(__dirname, '../src/pages', file), 'utf8');
        assert.equal(html.split(`id="${fragment}"`).length, 2, `${track.title} needs one destination for its film link`);
      }
    }
    if (track.about || track.page) assert.ok(track.name, `${track.title} needs a display name`);
  }
  // Nothing the listener sees may still carry the old suffixes.
  const names = catalog.tracks.map(track => track.name || track.title);
  assert.ok(!names.some(name => /\(Cover by|Rescore$| - /.test(name)), names.join(', '));
});

test('the opening Music description matches the catalog and film links follow the set', () => {
  const html = fs.readFileSync(path.join(__dirname, '../src/pages/music.html'), 'utf8');
  const first = html.match(/data-featured-track="([^"]+)"/)[1];
  const track = catalog.tracks.find(entry => entry.title === first);
  assert.equal(html.match(/data-player="about">([^<]+)<\/p>/)[1], track.about);
  assert.ok(html.indexOf('room__films') > html.lastIndexOf('data-featured-track='));
});

test('the public set opens on the isolated Frankenstahl score and has matching native audio controls', () => {
  const html = fs.readFileSync(path.join(__dirname, '../src/pages/music.html'), 'utf8');
  const titles = Array.from(html.matchAll(/data-featured-track="([^"]+)"/g), match => match[1]);
  const set = titles.map(title => catalog.tracks.find(track => track.title === title));
  const sources = Array.from(html.matchAll(/<audio controls preload="none" src="([^"]+)"/g), match => match[1]);
  assert.equal(titles[0], 'Frankenstahl');
  assert.equal(sources[0], 'assets/frankenstahl/music.mp3');
  assert.equal(set[0].page, 'frankenstahl.html');
  assert.equal(set[0].year, '2026');
  assert.equal(set[0]['art-kind'], 'genuine');
  assert.equal(html.match(/data-player="still" src="([^"]+)"/)[1], set[0].art);
  assert.equal(html.match(/data-player="page" href="([^"]+)"/)[1], set[0].page);
  assert.equal(html.match(/All (\d+) tracks/)[1], String(catalog.tracks.length));
  assert.deepEqual(sources, set.map(track => atob(track['src-e'])));
});

test('each IFMC track opens its own film in the shared player catalog', () => {
  const links = new Map(catalog.tracks.map(track => [track.name, track.page]));
  assert.equal(links.get('Walter'), 'ifmc.html');
  assert.equal(links.get('When The Clapping Stops'), 'ifmc.html#if-clap-title');
});

test('inspector reports missing and unregistered catalog data', t => {
  const f = buildFixture(t);
  f.config.pages.find(page => page.slug === 'music').musicCatalog = 'default';
  f.write('src/data/unused.json', '{}');
  const map = createSiteMap(f.config, f.root);
  assert.deepEqual(map.missing, ['src/data/music-tracks.json']);
  assert.deepEqual(map.unregistered, ['src/data/unused.json']);
});
