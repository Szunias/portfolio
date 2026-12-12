const { test } = require('node:test');
const assert = require('node:assert/strict');
const { Element, browser } = require('./helpers/browser-fixture.cjs');

function transitionFixture({ height = 568, openingHeight = 662, reduced = false, high = null } = {}) {
  const scene = new Element('div', { 'data-home-scene': '' });
  const opening = new Element('div', { class: 'home-scene__opening' });
  const hero = new Element('section', { class: 'hero' });
  const controls = new Element('div', { class: 'hero__base' });
  const launch = new Element('button');
  const header = new Element('header');
  scene.append(opening);
  opening.append(hero);
  const cinema = new Element('div', { class: 'hero__cinema' });
  hero.append(controls, cinema);
  controls.append(launch);
  // An optional second control higher up the opening, given as its box.
  const upper = high ? new Element('button') : null;
  if (upper) {
    upper.getBoundingClientRect = () => high;
    controls.append(upper);
  }
  opening.offsetHeight = openingHeight;
  header.offsetHeight = 70;
  // The launch control sits 40px above the foot of the opening, so the work
  // panel reaches it after 40px of travel past the pin point.
  hero.getBoundingClientRect = () => ({ top: 0 });
  launch.getBoundingClientRect = () => ({ top: opening.offsetHeight - 100, bottom: opening.offsetHeight - 40 });
  const fixture = browser({ '[data-home-scene]': [scene], '.site-header': [header] });
  fixture.window.innerHeight = height;
  fixture.window.scrollY = 0;
  scene.getBoundingClientRect = () => ({ top: header.offsetHeight - fixture.window.scrollY });
  const scrolls = [];
  fixture.window.scrollTo = options => {
    scrolls.push(options);
    fixture.window.scrollY = options.top;
  };
  const media = fixture.window.matchMedia('(prefers-reduced-motion: reduce)');
  media.matches = reduced;
  fixture.run('home-transition.js');
  async function focus({ keyboard = true } = {}) {
    launch.focusVisible = keyboard;
    fixture.document.activeElement = launch;
    await controls.emit('focusin', { target: launch });
  }
  return { ...fixture, scene, opening, hero, cinema, controls, launch, upper, header, media, scrolls, focus };
}

test('keyboard entry into a short hero cancels native focus scrolling before it covers the control', async () => {
  const fixture = transitionFixture();
  await fixture.focus();
  // Native focus scroll starts after focusin and can center this low control
  // beyond the sticky boundary, despite it having been visible before pinning.
  fixture.window.scrollY = 343;
  await fixture.window.emit('scroll');
  fixture.flushTimers();
  assert.equal(fixture.scrolls.length, 1);
  assert.equal(fixture.scrolls[0].behavior, 'instant');
  assert.equal(fixture.window.scrollY, 164);
  assert.equal(fixture.launch.inert, false);
  assert.equal(fixture.cinema.inert, false);
  assert.equal(fixture.document.activeElement, fixture.launch);
  assert.equal(fixture.hero.style.opacity, '1.0000');
});

test('keyboard reveal cancels focus scroll even before its first smooth-scroll frame', async () => {
  const fixture = transitionFixture();
  await fixture.focus();
  fixture.flushTimers();
  assert.equal(fixture.window.scrollY, 164);
  assert.equal(fixture.scrolls[0].behavior, 'instant');
  assert.equal(fixture.launch.inert, false);
});

test('keyboard focus on the opening project link stays below the sticky header', async () => {
  const fixture = transitionFixture({ height: 480, openingHeight: 810, high: { top: 210, bottom: 232 } });
  fixture.upper.focusVisible = true;
  fixture.document.activeElement = fixture.upper;
  await fixture.controls.emit('focusin', { target: fixture.upper });
  fixture.window.scrollY = 480;
  fixture.flushTimers();
  assert.ok(fixture.window.scrollY <= 210 - 12);
  assert.equal(fixture.upper.inert, false);
});

test('a pointer focus does not cancel Explore work anchor navigation', async () => {
  const fixture = transitionFixture();
  await fixture.focus({ keyboard: false });
  fixture.window.scrollY = 400;
  await fixture.window.emit('scroll');
  fixture.flushTimers();
  assert.equal(fixture.scrolls.length, 0);
  assert.equal(fixture.launch.inert, true);
});

test('manual scrolling after keyboard entry still covers and disables the hero', async () => {
  const fixture = transitionFixture();
  await fixture.focus();
  fixture.flushTimers();
  fixture.window.scrollY = 700;
  await fixture.window.emit('scroll');
  fixture.flushTimers();
  assert.equal(fixture.scrolls.length, 1);
  assert.equal(fixture.launch.inert, true);
  assert.equal(fixture.cinema.inert, true);
  assert.ok(!fixture.opening.inert, 'The page heading remains available');
});

test('reduced motion keeps native focus scrolling and ordinary document flow', async () => {
  const fixture = transitionFixture({ reduced: true });
  await fixture.focus();
  fixture.window.scrollY = 343;
  await fixture.window.emit('scroll');
  fixture.flushTimers();
  assert.equal(fixture.scrolls.length, 0);
  assert.equal(fixture.window.scrollY, 343);
  assert.equal(fixture.launch.inert, false);
  assert.equal(fixture.scene.classList.contains('has-cinematic-transition'), false);
});

test('a pending hero reveal cannot pull focus back from another section', async () => {
  const fixture = transitionFixture();
  await fixture.focus();
  fixture.document.activeElement = new Element('a');
  fixture.window.scrollY = 343;
  fixture.flushTimers();
  assert.equal(fixture.scrolls.length, 0);
});

test('keyboard reveal also keeps controls visible when the hero fits the viewport', async () => {
  const fixture = transitionFixture({ height: 900, openingHeight: 830 });
  await fixture.focus();
  fixture.window.scrollY = 80;
  fixture.flushTimers();
  assert.equal(fixture.window.scrollY, 0);
  assert.equal(fixture.launch.inert, false);
});

test('resizing preserves keyboard focus when a short hero becomes a full-height desktop opening', async () => {
  const fixture = transitionFixture();
  await fixture.focus();
  fixture.flushTimers();
  assert.equal(fixture.window.scrollY, 164);
  fixture.window.innerHeight = 900;
  fixture.header.offsetHeight = 86;
  fixture.opening.offsetHeight = 814;
  await fixture.window.emit('resize');
  assert.equal(fixture.window.scrollY, 0);
  assert.equal(fixture.launch.inert, false);
  assert.equal(fixture.document.activeElement, fixture.launch);
  assert.equal(fixture.hero.style.opacity, '1.0000');
});

test('resizing to a short screen reveals the newly offscreen keyboard control', async () => {
  const fixture = transitionFixture({ height: 900, openingHeight: 830 });
  await fixture.focus();
  fixture.flushTimers();
  fixture.window.innerHeight = 568;
  fixture.opening.offsetHeight = 662;
  await fixture.window.emit('resize');
  assert.equal(fixture.window.scrollY, 164);
  assert.equal(fixture.launch.inert, false);
  assert.equal(fixture.document.activeElement, fixture.launch);
});

test('resizing does not override pointer focus or focus outside the hero', async () => {
  for (const elsewhere of [false, true]) {
    const fixture = transitionFixture();
    await fixture.focus({ keyboard: elsewhere });
    if (elsewhere) {
      const other = new Element('a');
      other.focusVisible = true;
      fixture.document.activeElement = other;
    }
    fixture.flushTimers();
    fixture.window.scrollY = 164;
    fixture.window.innerHeight = 900;
    fixture.opening.offsetHeight = 830;
    await fixture.window.emit('resize');
    assert.equal(fixture.scrolls.length, 0);
    assert.equal(fixture.window.scrollY, 164);
    assert.equal(fixture.launch.inert, true);
  }
});

test('resizing in reduced-motion mode preserves native scrolling with keyboard focus', async () => {
  const fixture = transitionFixture({ reduced: true });
  await fixture.focus();
  fixture.flushTimers();
  fixture.window.scrollY = 164;
  fixture.window.innerHeight = 900;
  fixture.opening.offsetHeight = 830;
  await fixture.window.emit('resize');
  assert.equal(fixture.scrolls.length, 0);
  assert.equal(fixture.window.scrollY, 164);
  assert.equal(fixture.launch.inert, false);
});

test('a control still in view keeps working until the work panel reaches it', async () => {
  // 500px above the foot of the opening: the panel reaches it after 500px.
  const fixture = transitionFixture({ height: 900, openingHeight: 830, high: { top: 270, bottom: 330 } });
  const high = fixture.upper;
  fixture.window.scrollY = 100;
  await fixture.window.emit('scroll');
  fixture.flushTimers();
  assert.equal(high.inert, false);
  assert.equal(fixture.launch.inert, true);
  fixture.window.scrollY = 520;
  await fixture.window.emit('scroll');
  fixture.flushTimers();
  assert.equal(high.inert, true);
});

test('every control is disabled once the hero has mostly faded', async () => {
  // Never reached by the panel within this scroll: only the fade disables it.
  const fixture = transitionFixture({ height: 900, openingHeight: 830, high: { top: 0, bottom: 40 } });
  const high = fixture.upper;
  fixture.window.scrollY = 500;
  await fixture.window.emit('scroll');
  fixture.flushTimers();
  assert.equal(high.inert, false);
  fixture.window.scrollY = 600;
  await fixture.window.emit('scroll');
  fixture.flushTimers();
  assert.equal(high.inert, true);
});
