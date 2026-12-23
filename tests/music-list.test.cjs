const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { injectMusic, validateMusic } = require('../scripts/build/music-list.cjs');
const { attrValue, decodeBase64Attr, decodeHtmlAttr } = require('../scripts/build/html-utils.cjs');

const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const catalog = JSON.parse(read('src/data/music-tracks.json'));
const page = read('src/pages/music.html');
const html = injectMusic(page, catalog);
const buttons = name => [...html.matchAll(new RegExp(`<button class="${name}[^>]*>`, 'g'))].map(match => match[0]);
const tune = (title, extra = {}) => ({ title, artist: 'Igor', duration: '1:00', year: '2026', kind: 'release', 'src-e': 'YS5tcDM=', ...extra });

test('the published catalog is valid and opens with a short choice', () => {
  assert.doesNotThrow(() => validateMusic(catalog));
  assert.ok(catalog.picks.length >= 5 && catalog.picks.length <= 8, `${catalog.picks.length} picks`);
});

for (const [problem, broken, message] of [
  ['it has no tracks', { tracks: [], picks: [{ title: 'One' }] }, /must contain tracks/],
  ['a title appears twice', { tracks: [tune('One'), tune('One')], picks: [{ title: 'One' }] }, /Duplicate music catalog title: One/],
  ['a track has no file address', { tracks: [tune('One', { 'src-e': '' })], picks: [{ title: 'One' }] }, /"One" is missing src-e/],
  ['a track is neither a release nor a sketch', { tracks: [tune('One', { kind: 'demo' })], picks: [{ title: 'One' }] }, /Unknown kind for One: demo/],
  ['it names no picks', { tracks: [tune('One')] }, /must name its picks/],
  ['a pick is not a track', { tracks: [tune('One')], picks: [{ title: 'Two' }] }, /unknown track: Two/],
]) test(`the build refuses a catalog when ${problem}`, () => assert.throws(() => validateMusic(broken), message));

test('every encoded address opens a file that exists', () => {
  for (const track of catalog.tracks) {
    const file = decodeBase64Attr(track['src-e']);
    assert.match(file, /\.(?:mp3|m4a|wav)$/, track.title);
    const source = decodeURIComponent(file.startsWith('assets/') ? `src/${file}` : file);
    assert.ok(fs.existsSync(path.join(root, source)), `${track.title}: ${file}`);
  }
});

test('the page lists the picks first and then every track once', () => {
  const tapes = buttons('tape');
  const rows = buttons('row');
  const address = tag => attrValue(tag, 'data-src-e');
  assert.deepEqual(tapes.map(address), catalog.picks.map(pick => catalog.tracks.find(track => track.title === pick.title)['src-e']));
  assert.deepEqual(rows.map(address).sort(), catalog.tracks.map(track => track['src-e']).sort());
  for (const tag of [...tapes, ...rows]) {
    assert.equal(attrValue(tag, 'type'), 'button');
    assert.ok(decodeHtmlAttr(attrValue(tag, 'data-tape')).trim());
  }
  assert.doesNotMatch(html, /<!-- MUSIC_/);
});

test('the number in the summary is the number of tracks', () => {
  const summary = page.match(/<summary>([^<]*)<\/summary>/)[1];
  assert.equal(Number(summary.match(/\d+/)?.[0]), catalog.tracks.length, summary);
});
