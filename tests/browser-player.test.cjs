/* tape.js: one player for the whole page. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { browser } = require('./helpers/browser-fixture.cjs');

const PAGE = `<main>
<a class="tape" data-tape="Music only" href="assets/music.mp3">Music only</a>
<ul data-tapes="continue">
  <li><button type="button" data-tape="First" data-artist="Igor &amp; friends" data-src-e="${btoa('assets/first.mp3')}">First</button></li>
  <li><button type="button" data-tape="Second" data-src-e="${btoa('assets/second.mp3')}">Second</button></li>
</ul></main>`;

function open(options) {
  const page = browser(PAGE, options).run('tape.js');
  const [link, first, second] = page.$$('[data-tape]');
  return { ...page, link, first, second, audio: page.window.audios[0] };
}
const settle = () => new Promise(setImmediate);

test('a page without tapes gets no player', () => {
  assert.equal(browser('<p>Text</p>').run('tape.js').window.audios.length, 0);
});

test('pressing a tape opens the player, marks the tape and plays its file', () => {
  const { link, audio, $, document } = open();
  assert.equal($('.deck'), null, 'nothing is on screen before somebody presses play');
  assert.equal(link.click().defaultPrevented, true);
  assert.equal(audio.src, 'https://example.test/assets/music.mp3');
  assert.equal(audio.paused, false);
  assert.equal($('.deck__title').textContent, 'Music only');
  assert.equal($('.deck__toggle').getAttribute('aria-label'), 'Pause');
  assert.equal(link.getAttribute('aria-current'), 'true');
  assert.ok(link.classList.contains('is-playing') && document.body.classList.contains('has-deck'));
});

test('encoded addresses are decoded and only one tape plays at a time', () => {
  const { link, first, audio, window } = open();
  link.click();
  first.click();
  assert.equal(window.audios.length, 1);
  assert.equal(audio.src, 'https://example.test/assets/first.mp3');
  assert.equal(link.getAttribute('aria-current'), null);
  assert.ok(!link.classList.contains('is-playing') && first.classList.contains('is-playing'));
});

test('the same tape and the player button both pause and go on', () => {
  const { first, audio, $ } = open();
  first.click();
  first.click();
  assert.equal(audio.paused, true);
  assert.equal($('.deck__toggle').getAttribute('aria-label'), 'Play');
  assert.ok(first.classList.contains('is-on') && !first.classList.contains('is-playing'));
  $('.deck__toggle').click();
  assert.equal(audio.paused, false);
  assert.equal(audio.plays, 2);
});

test('a click that asks for a new tab is left to the browser', () => {
  for (const key of ['metaKey', 'ctrlKey', 'shiftKey', 'altKey']) {
    const { link, audio } = open();
    assert.equal(link.click({ [key]: true }).defaultPrevented, false, key);
    assert.equal(audio.paused, true, key);
  }
});

test('dragging shows the new time first and moves the track when the hand lets go', () => {
  const { first, audio, $ } = open();
  first.click();
  audio.loaded(200);
  audio.currentTime = 50;
  audio.emit('timeupdate');
  const seek = $('input');
  assert.equal(seek.value, '250');
  assert.equal($('.deck__time').textContent, '0:50 of 3:20');
  seek.value = '500';
  seek.emit('input');
  audio.emit('timeupdate');
  assert.equal(seek.value, '500', 'playback does not pull the handle back');
  assert.equal(seek.getAttribute('aria-valuetext'), '1:40 of 3:20', 'playback does not overwrite the time under the hand');
  assert.equal(audio.currentTime, 50);
  seek.emit('change');
  assert.equal(audio.currentTime, 100);
});

test('closing stops the sound, removes the player and returns to the tape', () => {
  const { first, audio, $, document } = open();
  first.click();
  $('.deck__close').click();
  assert.equal(audio.paused, true);
  assert.equal($('.deck'), null);
  assert.ok(document.activeElement === first);
  assert.ok(!first.classList.contains('is-on') && !document.body.classList.contains('has-deck'));
});

test('a list goes on to the next track and stops after the last one', () => {
  const { link, first, second, audio, $ } = open();
  link.click();
  audio.finish();
  assert.equal($('.deck__title').textContent, 'Music only', 'a single tape does not start another');
  first.click();
  audio.finish();
  assert.equal($('.deck__title').textContent, 'Second');
  assert.ok(second.classList.contains('is-playing'));
  audio.finish();
  assert.ok(!second.classList.contains('is-playing'));
  assert.equal(audio.plays, 3);
});

test('a film that opens pauses the tape', () => {
  const { first, audio, document, window } = open();
  first.click();
  document.dispatchEvent(new window.CustomEvent('site:quiet'));
  assert.equal(audio.paused, true);
});

test('a track that does not load says so, stops showing "playing" and can be pressed again', async () => {
  const { first, audio, $ } = open();
  first.click();
  // Browsers keep "paused" false when a file fails, and refuse play() until the file is asked for again.
  audio.error = { code: 4 };
  audio.emit('error');
  await settle();
  assert.match($('.deck__title').textContent, /did not load/);
  assert.equal($('.deck__toggle').getAttribute('aria-label'), 'Play');
  assert.ok(!first.classList.contains('is-playing'));
  first.click();
  assert.equal(audio.error, null, 'the file is asked for again');
  assert.equal(audio.paused, false);
  assert.equal($('.deck__title').textContent, 'First');
});
