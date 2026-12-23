/* film.js, quilt.js, paper.js and contact.js. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { browser } = require('./helpers/browser-fixture.cjs');
const { loadProjects, quiltHtml } = require('../scripts/build/project-index.cjs');
const { loadLetters } = require('../scripts/build/lettering.cjs');

const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');

/* ---------- film.js ---------- */

const FILMS = `
<a href="assets/film.mp4" data-film="The film" data-poster="assets/still.webp" data-captions="assets/film.vtt">Watch</a>
<a href="https://www.youtube.com/watch?v=abc_1" data-film="On YouTube" data-youtube="abc_1">Watch</a>
<a href="about.html">About</a>`;

test('a film link opens its file over the page and quiets the music', () => {
  const { $, document } = browser(FILMS).run('film.js');
  let quiet = 0;
  document.addEventListener('site:quiet', () => { quiet += 1; });
  assert.equal($('[data-film]').click().defaultPrevented, true);
  const cinema = $('.cinema');
  const video = $('video');
  assert.equal(cinema.open, true);
  assert.equal($(`#${cinema.getAttribute('aria-labelledby')}`).textContent, 'The film');
  assert.equal(video.src, 'https://example.test/assets/film.mp4');
  assert.equal(video.getAttribute('poster'), 'assets/still.webp');
  assert.equal(video.controls, true);
  assert.equal(video.loads, 1, 'Safari wants the file asked for during the press');
  assert.ok(!video.playing, 'the still opens first');
  cinema.emit('animationend');
  assert.equal(video.playing, true);
  assert.equal($('track').src, 'https://example.test/assets/film.vtt');
  assert.ok(document.activeElement === video);
  assert.equal(quiet, 1);
});

test('with reduced motion the film starts at once', () => {
  const { $ } = browser(FILMS, { globals: { matchMedia: () => ({ matches: true }) } }).run('film.js');
  $('[data-film]').click();
  assert.equal($('video').playing, true);
});

test('Escape and Close fold the window back into what was pressed, once', async () => {
  const { $ } = browser(FILMS).run('film.js');
  $('[data-film]').click();
  const cinema = $('.cinema');
  let end;
  const folds = [];
  cinema.style.getPropertyValue = name => cinema.style[name];
  cinema.animate = steps => { folds.push(steps.at(-1).clipPath); return { finished: new Promise(resolve => { end = resolve; }) }; };
  assert.equal(cinema.emit('cancel').defaultPrevented, true);
  $('.cinema__close').click();
  assert.deepEqual(folds, [cinema.style['--from']]);
  assert.equal(cinema.open, true, 'still folding');
  end();
  await new Promise(setImmediate);
  assert.equal(cinema.open, false);
  assert.equal($('video'), null);
});

test('closing removes the film, so nothing keeps playing, and the next film is alone', () => {
  const { $, $$, document } = browser(FILMS).run('film.js');
  const [file, youtube] = $$('[data-film]');
  file.click();
  $('.cinema__close').click();
  assert.equal($('.cinema').open, false);
  assert.equal($('video'), null);
  youtube.click();
  const frame = $('iframe');
  assert.equal($$('.cinema').length, 1);
  assert.equal($('video'), null);
  assert.equal(frame.title, 'On YouTube');
  assert.match(frame.src, /^https:\/\/www\.youtube-nocookie\.com\/embed\/abc_1\?/);
  $('.cinema').close();
  assert.equal($('iframe'), null);
  assert.ok(document.body.contains($('.cinema')));
});

test('Back closes the film and not the page, and Close leaves no extra step behind', async () => {
  const { $, window } = browser(FILMS).run('film.js');
  $('[data-film]').click();
  assert.equal(window.history.state.film, true);
  window.history.back(); // what the browser does before it says popstate
  window.emit('popstate');
  await new Promise(setImmediate);
  assert.equal($('.cinema').open, false);
  $('[data-film]').click();
  $('.cinema__close').click();
  await new Promise(setImmediate);
  assert.equal(window.history.state, null);
});

test('the page policy allows the one address films are embedded from', () => {
  const policy = read('src/partials/head.html').match(/frame-src ([^;]+);/)[1];
  assert.ok(read('src/js/film.js').includes(`${policy}/embed/`), policy);
});

test('new-tab clicks, other links and browsers without dialogs follow the link', () => {
  const { $, $$ } = browser(FILMS).run('film.js');
  for (const detail of [{ metaKey: true }, { ctrlKey: true }, { shiftKey: true }, { altKey: true }, { button: 1 }]) {
    assert.equal($('[data-film]').click(detail).defaultPrevented, false);
  }
  assert.equal($$('a')[2].click().defaultPrevented, false);
  assert.equal($('.cinema'), null);
  const old = browser(FILMS, { globals: { HTMLDialogElement: undefined } }).run('film.js');
  assert.equal(old.$('[data-film]').click().defaultPrevented, false);
});

/* ---------- quilt.js ---------- */

const projects = loadProjects();

function quilt(hash = '', columns = 5) {
  const page = browser(read('src/pages/projects.html').replace('<!-- PROJECT_QUILT -->', quiltHtml(projects, loadLetters())),
    { url: `https://example.test/projects.html${hash}` });
  const list = page.$('[data-quilt]');
  list.clientWidth = 1400;
  Object.defineProperty(list, 'computed', { get: () => ({ gridTemplateColumns: /repeat\((\d+)/.exec(list.style.gridTemplateColumns || '')
    ? Array(Number(/repeat\((\d+)/.exec(list.style.gridTemplateColumns)[1])).fill('1px').join(' ') : Array(columns).fill('1px').join(' ') }) });
  page.run('quilt.js');
  const shown = () => list.children.filter(item => !item.hidden);
  return { ...page, list, shown, slugs: () => shown().map(item => item.querySelector('a').attributes.href.replace('.html', '')) };
}
const doing = work => projects.filter(project => project.did.includes(work)).map(project => project.slug);

test('a shared address opens its view, and an unknown one shows everything', () => {
  for (const work of ['sound', 'music', 'code']) {
    const { slugs, $ } = quilt(`#${work}`);
    assert.deepEqual(slugs().sort(), doing(work).sort());
    assert.equal($('[aria-current]').dataset.view, work);
    assert.equal($('[data-quilt-status]').textContent, `${doing(work).length} projects`);
  }
  for (const hash of ['', '#contact']) {
    const { slugs, $ } = quilt(hash);
    assert.deepEqual(slugs().sort(), projects.map(project => project.slug).sort());
    assert.equal($('[aria-current]').dataset.view, 'all');
  }
});

test('pressing a view filters in place and keeps the address shareable', () => {
  const { $, $$, slugs, window } = quilt();
  assert.equal($('[data-view="music"]').click().defaultPrevented, true);
  assert.deepEqual(slugs().sort(), doing('music').sort());
  assert.equal(window.location.hash, '#music');
  assert.equal($$('[aria-current]').length, 1);
  $('[data-view="all"]').click();
  assert.equal(slugs().length, projects.length);
  assert.equal(window.location.href, 'https://example.test/projects.html');
});

test('hand-cut neighbours still meet, the outer edge stays straight and no two alike touch', () => {
  // Every corner is written as its distance from a corner of the grid cells.
  const corners = (item, row, column, span) => {
    const pairs = item.querySelector('a').style.clipPath.match(/^polygon\((.*)\)$/)[1].split(', ').map(pair => pair.match(/calc\([^)]*\)|\S+/g));
    const bottom = pairs.slice(span + 1).reverse();
    const at = (pair, step, edge) => {
      const x = pair[0].startsWith('calc') ? 26 - parseFloat(pair[0].split('- ')[1]) : parseFloat(pair[0]) - 26 - step * 1400 / at.columns;
      const y = pair[1].startsWith('calc') ? 26 - parseFloat(pair[1].split('- ')[1]) : parseFloat(pair[1]) - 26;
      return [`${row + edge},${column + step}`, x.toFixed(1), y.toFixed(1)];
    };
    at.columns = corners.columns;
    return [...pairs.slice(0, span + 1).map((pair, step) => at(pair, step, 0)), ...bottom.map((pair, step) => at(pair, step, 1))];
  };
  for (const columns of [5, 4, 3, 2]) {
    corners.columns = columns;
    const seen = new Map();
    const colours = [];
    const items = quilt('', columns).shown();
    let cell = 0;
    for (const item of items) {
      const span = Number(/span (\d)/.exec(item.style.gridColumn || '')?.[1] || 1);
      const row = Math.floor(cell / columns);
      const column = cell % columns;
      assert.ok(column + span <= columns, 'a field stays in its row');
      const colour = /field--(\w+)/.exec(item.querySelector('a').className)[1];
      for (let step = 0; step < span; step += 1) {
        assert.notEqual(colour, colours[cell + step - columns], `${columns} columns, cell ${cell}`);
        if (!step && column) assert.notEqual(colour, colours[cell - 1], `${columns} columns, cell ${cell}`);
      }
      for (let step = 0; step < span; step += 1) colours[cell + step] = colour;
      for (const [place, x, y] of corners(item, row, column, span)) {
        if (seen.has(place)) assert.deepEqual([x, y], seen.get(place), `${columns} columns, corner ${place}`);
        seen.set(place, [x, y]);
        const [r, c] = place.split(',').map(Number);
        if (c === 0 || c === columns) assert.equal(Number(x), 0, `${columns} columns, corner ${place}`);
        if (r === 0) assert.equal(Number(y), 0, `${columns} columns, corner ${place}`);
      }
      cell += span;
    }
    assert.equal(cell % columns, 0, 'the last row is full');
    assert.equal(items[0].querySelector('a').getAttribute('href'), 'frankenstahl.html');
  }
});

/* ---------- paper.js ---------- */

function paper(body, options) {
  const page = browser(body, options);
  page.run('paper.js');
  const transition = () => { let end; const finished = new Promise(resolve => { end = resolve; }); return { finished, end: async () => { end(); await new Promise(setImmediate); } }; };
  return { ...page, transition, leave: (url, viewTransition) => page.window.emit('pageswap', { viewTransition, activation: { entry: { url } } }), arrive: viewTransition => page.window.emit('pagereveal', { viewTransition }) };
}
const FIELD = '<a class="patch" href="ray.html"><img class="figure" src="a.webp" alt=""></a><a href="about.html">About</a>';

test('leaving through a field names it and hands its outline to the next page', async () => {
  const { $, leave, window, transition } = paper(FIELD);
  const link = $('.patch');
  Object.assign(link, { box: { width: 200, height: 100 }, computed: { clipPath: 'polygon(20px 10%, 90% 10px, 180px 90px, 10% 90%)' } });
  const move = transition();
  leave('https://example.test/ray.html', move);
  assert.equal(link.style.viewTransitionName, 'field');
  assert.equal($('.figure').style.viewTransitionName, 'figure');
  assert.equal(window.sessionStorage.getItem('paper-from'), 'polygon(10.0% 10.0%, 90.0% 10.0%, 90.0% 90.0%, 10.0% 90.0%)');
  await move.end();
  assert.equal(link.style.viewTransitionName, '', 'a page kept for "back" is left clean');
});

test('the outline of a hand-cut field in the quilt survives its calc() corners', () => {
  const { $, leave, window, transition } = paper(FIELD);
  Object.assign($('.patch'), { box: { width: 200, height: 100 },
    computed: { clipPath: 'polygon(20px 10px, calc(100% - 20px) 10px, calc(100% - 20px) calc(100% - 10px), 20px calc(100% - 10px))' } });
  leave('https://example.test/ray.html', transition());
  assert.equal(window.sessionStorage.getItem('paper-from'), 'polygon(10.0% 10.0%, 90.0% 10.0%, 90.0% 90.0%, 10.0% 90.0%)');
});

test('the list of all projects unfolds as a whole page, from where its field stood in the window', () => {
  const all = paper('<a class="patch tile--all" href="projects.html">All projects</a>');
  Object.assign(all.$('.patch'), { box: { left: 720, top: 450, width: 720, height: 450 }, computed: { clipPath: 'polygon(0px 0px, 720px 0px, 720px 450px, 0px 450px)' } });
  all.leave('https://example.test/projects.html', all.transition());
  assert.equal(all.window.sessionStorage.getItem('paper-from'), 'polygon(50.0% 50.0%, 100.0% 50.0%, 100.0% 100.0%, 50.0% 100.0%)');
  const list = paper('<section class="index-head"></section>');
  list.window.sessionStorage.setItem('paper-from', 'polygon(50% 50%)');
  list.arrive(list.transition());
  assert.equal(list.document.dataset.unfold, 'page');
});

test('the next page unfolds from that outline once', async () => {
  const { document, arrive, window, transition } = paper('<header class="hero"></header>');
  window.sessionStorage.setItem('paper-from', 'polygon(0% 0%)');
  const move = transition();
  arrive(move);
  assert.equal(document.style['--from'], 'polygon(0% 0%)');
  assert.equal(document.dataset.unfold, 'field');
  assert.equal(window.sessionStorage.getItem('paper-from'), null);
  await move.end();
  assert.ok(!('data-unfold' in document.attributes));
});

test('going back folds the page into the field it came from, but only on this site', () => {
  for (const [from, name] of [['https://example.test/ray.html', 'field'], ['https://elsewhere.test/ray.html', undefined]]) {
    const { $, arrive, transition } = paper(FIELD, { globals: { navigation: { activation: { from: { url: from } } } } });
    arrive(transition());
    assert.equal($('.patch').style.viewTransitionName, name);
  }
});

test('without a transition, or through an ordinary link, nothing is touched', () => {
  const { $, leave, arrive, window, transition } = paper(FIELD);
  leave('https://example.test/ray.html', null);
  leave('https://example.test/about.html', transition());
  arrive(null);
  assert.equal($('.patch').style.viewTransitionName, undefined);
  assert.equal(window.sessionStorage.getItem('paper-from'), null);
});

/* ---------- contact.js ---------- */

function contact(now, globals = {}) {
  class Clock extends Date { constructor() { super(now); } static now() { return Date.parse(now); } }
  return browser(read('src/pages/contact.html'), { globals: { Date: Clock, ...globals } }).run('contact.js');
}

test('the clock shows the time in Graz, whatever the clock of the visitor says', () => {
  const { $ } = contact('2026-12-23T12:05:30Z');
  assert.match($('[data-clock-text]').textContent, /^It’s 13:05 in Graz\. /);
  assert.equal($('[data-hand="hour"]').getAttribute('transform'), 'rotate(32.5)');
  assert.equal($('[data-hand="minute"]').getAttribute('transform'), 'rotate(30)');
  assert.match(contact('2026-07-01T22:30:00Z').$('[data-clock-text]').textContent, /^It’s 0:30 in Graz\. /);
});

test('with reduced motion the second hand is put away', () => {
  const { $ } = contact('2026-12-23T12:05:30Z', { matchMedia: () => ({ matches: true }) });
  assert.equal($('[data-hand="second"]').getAttribute('visibility'), 'hidden');
});

test('the copy button appears only when copying works, and says what happened', async () => {
  assert.equal(contact('2026-12-23T12:00:00Z').$('[data-copy]').hidden, true);
  for (const [writeText, result] of [[async () => {}, 'Copied'], [async () => { throw new Error('denied'); }, 'Could not copy']]) {
    const page = contact('2026-12-23T12:00:00Z', { navigator: { clipboard: { writeText } } });
    const button = page.$('[data-copy]');
    assert.equal(button.hidden, false);
    button.click();
    await new Promise(setImmediate);
    assert.equal(button.textContent, result);
    page.later();
    assert.equal(button.textContent, 'Copy');
  }
});
