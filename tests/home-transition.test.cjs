const { test } = require('node:test');
const assert = require('node:assert/strict');
const { Element, browser } = require('./helpers/browser-fixture.cjs');

function transitionFixture({ openingHeight = 800, reduced = false } = {}) {
  const scene = new Element('div', { 'data-home-scene': '' });
  const opening = new Element('div', { class: 'home-scene__opening' });
  const hero = new Element('section', { class: 'hero' });
  const picture = new Element('div', { class: 'hero__preview' });
  const launch = new Element('button');
  const header = new Element('header');
  scene.append(opening);
  opening.append(hero);
  hero.append(picture, launch);
  opening.offsetHeight = openingHeight;
  header.offsetHeight = 70;
  const fixture = browser({ '[data-home-scene]': [scene], '.site-header': [header] });
  fixture.window.scrollY = 0;
  scene.getBoundingClientRect = () => ({ top: header.offsetHeight - fixture.window.scrollY });
  const scrolls = [];
  fixture.window.scrollTo = options => {
    scrolls.push(options);
    fixture.window.scrollY = options.top;
  };
  const media = fixture.window.matchMedia('(prefers-reduced-motion: reduce)');
  media.matches = reduced;
  const states = [];
  hero.addEventListener('hero:transition', event => states.push(event.detail.previewCovered));
  fixture.run('home-transition.js');
  async function scroll(top) {
    fixture.window.scrollY = top;
    await fixture.window.emit('scroll');
    fixture.flushTimers();
  }
  return { ...fixture, opening, hero, picture, launch, media, scrolls, states, scroll };
}

test('the opening moves only with the page and its picture dims as it leaves', async () => {
  const fixture = transitionFixture();
  assert.equal(fixture.picture.style.opacity, '');
  await fixture.scroll(400);
  assert.equal(fixture.picture.style.opacity, '0.650');
  assert.ok(!fixture.hero.style.transform && !fixture.hero.style.opacity);
  assert.ok(!fixture.launch.inert, 'Controls still on screen keep working');
  assert.equal(fixture.scrolls.length, 0);
  await fixture.scroll(0);
  assert.equal(fixture.picture.style.opacity, '');
});

test('the player hears once when the opening has left and once when it returns', async () => {
  const fixture = transitionFixture();
  await fixture.scroll(700);
  assert.deepEqual(fixture.states, []);
  await fixture.scroll(800);
  await fixture.scroll(1600);
  assert.deepEqual(fixture.states, [true]);
  await fixture.scroll(300);
  assert.deepEqual(fixture.states, [true, false]);
});

test('reduced motion keeps the picture unchanged but still reports the player', async () => {
  const fixture = transitionFixture({ reduced: true });
  await fixture.scroll(400);
  assert.equal(fixture.picture.style.opacity, '');
  await fixture.scroll(800);
  assert.deepEqual(fixture.states, [true]);
});

test('changing the motion preference while scrolled updates the picture', async () => {
  const fixture = transitionFixture();
  await fixture.scroll(400);
  fixture.media.matches = true;
  await fixture.media.emit('change');
  assert.equal(fixture.picture.style.opacity, '');
});

test('revealing the player returns to the top of the opening at once', async () => {
  const fixture = transitionFixture();
  await fixture.scroll(400);
  await fixture.hero.emit('hero:reveal');
  assert.equal(fixture.scrolls.length, 1);
  assert.equal(fixture.scrolls[0].top, 0);
  assert.equal(fixture.scrolls[0].behavior, 'instant');
  assert.equal(fixture.picture.style.opacity, '');
});

test('a resize measures the opening again', async () => {
  const fixture = transitionFixture();
  await fixture.scroll(400);
  fixture.opening.offsetHeight = 1600;
  await fixture.window.emit('resize');
  assert.equal(fixture.picture.style.opacity, '0.825');
});
