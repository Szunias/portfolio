'use strict';

/* Looks at the built site in a real browser: every registered page in eight
   window sizes, then the parts that move, play or filter.

     npm run build
     NODE_PATH=<folder with playwright>/node_modules node scripts/check-site.cjs [slug ...]

   PORTFOLIO_BROWSER=chrome uses the installed Chrome instead of Playwright's
   Chromium, PORTFOLIO_DIST serves another folder than dist/, and
   PORTFOLIO_WORKERS says how many pages to open at a time (4).
   Failures go to the screen, to layout-results/report.json and, for layouts,
   to a picture beside it. npm test and the build do not need Playwright. */
const fs = require('node:fs');
const path = require('node:path');
const { once } = require('node:events');
const { chromium } = require('playwright');
const { createPreviewServer } = require('./serve-dist.cjs');
const config = require('../site.config.cjs');
const projects = require('../src/data/projects.json');

const ROOT = path.join(__dirname, '..');
const RESULTS = path.join(ROOT, 'layout-results');
const DESKTOP = [1440, 900];
const PHONE = [390, 844];
const SIZES = [DESKTOP, [1920, 1080], [1366, 650], [1024, 768], [768, 1024], [844, 390], PHONE, [320, 640]];
const HOME_SIZES = [[1100, 760], [1280, 600], [1280, 720], [2560, 1080]];
// How many windows tall a page may be, so that pages stay short.
const TALLEST = { '1440x900': 2.6, '390x844': 3.6 };

const only = process.argv.slice(2);
const pages = config.pages.filter(page => !only.length || only.includes(page.slug));
const failures = [];
const counts = new Map();
let origin = '';

const address = slug => `${origin}/${slug === 'index' ? '' : `${slug}.html`}`;
const label = ([width, height]) => `${width}x${height}`;

/** Runs one check, counts it, and records what went wrong. */
async function check(name, slug, where, run) {
  const count = counts.get(name) || { run: 0, failed: 0 };
  counts.set(name, count);
  count.run += 1;
  let problems;
  try { problems = await run() || []; } catch (error) { problems = [error.message.split('\n')[0]]; }
  if (problems.length) count.failed += 1;
  for (const problem of problems) failures.push({ slug, where, check: name, problem });
  return problems.length === 0;
}
const expect = (condition, problem) => (condition ? [] : [problem]);

/* ---------- in the page ---------- */

/** Everything about one laid-out page that can be measured. Runs in the browser. */
function measure({ phone, oneWindow, tallest, targetsOnly }) {
  if (targetsOnly) return targets();
  const problems = { layout: [], text: [], contrast: [], covered: [], seams: [], targets: [] };
  const height = innerHeight;
  const width = document.documentElement.clientWidth;
  const say = text => `"${text.trim().replace(/\s+/g, ' ').slice(0, 48)}"`;

  /* structure */
  const headings = document.querySelectorAll('h1').length;
  if (headings !== 1) problems.layout.push(`${headings} h1 headings`);
  const wide = document.documentElement.scrollWidth;
  if (wide > width) problems.layout.push(`scrolls sideways: ${wide}px in a ${width}px window`);
  const windows = document.documentElement.scrollHeight / height;
  if (oneWindow && document.documentElement.scrollHeight !== height) problems.layout.push(`is ${windows.toFixed(2)} windows tall instead of one`);
  if (tallest && windows > tallest) problems.layout.push(`is ${windows.toFixed(2)} windows tall, more than ${tallest}`);

  /* colours */
  const pen = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
  const colours = new Map();
  const rgba = colour => {
    if (!colours.has(colour)) {
      pen.clearRect(0, 0, 1, 1);
      pen.fillStyle = colour;
      pen.fillRect(0, 0, 1, 1);
      colours.set(colour, [...pen.getImageData(0, 0, 1, 1).data]);
    }
    return colours.get(colour);
  };
  const light = ([r, g, b]) => [r, g, b].map(value => value / 255)
    .map(value => (value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4))
    .reduce((sum, value, index) => sum + value * [.2126, .7152, .0722][index], 0);
  const contrast = (a, b) => { const [low, high] = [light(a), light(b)].sort((x, y) => x - y); return (high + .05) / (low + .05); };
  // A slanted field is painted by the ::before of the element.
  const paper = element => {
    const own = getComputedStyle(element).backgroundColor;
    const before = getComputedStyle(element, '::before');
    return rgba(own)[3] > 250 || before.content === 'none' || before.position !== 'absolute' || before.zIndex !== '-1' ? own : before.backgroundColor;
  };
  const paints = element => rgba(paper(element))[3] > 250;

  /* the cut-outs: which points of the page are really covered by the figure */
  const figures = [...document.querySelectorAll('img.figure, img.second')].filter(image => image.naturalWidth).map(image => {
    const scale = Math.min(1, 700 / image.naturalWidth);
    const canvas = Object.assign(document.createElement('canvas'), { width: image.naturalWidth * scale, height: image.naturalHeight * scale });
    const context = canvas.getContext('2d');
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
    const style = getComputedStyle(image);
    const place = style.objectPosition.split(' ');
    const turned = -(parseFloat(style.rotate) || 0) * Math.PI / 180;
    return { image, opaque(pageX, pageY) {
      const outer = image.getBoundingClientRect();
      const middle = [(outer.left + outer.right) / 2, (outer.top + outer.bottom) / 2];
      // A figure lying on its side: turn the point back instead of the picture.
      const [dx, dy] = [pageX - middle[0], pageY - middle[1]];
      const x = middle[0] + dx * Math.cos(turned) - dy * Math.sin(turned);
      const y = middle[1] + dx * Math.sin(turned) + dy * Math.cos(turned);
      const box = turned ? { width: image.offsetWidth, height: image.offsetHeight, left: middle[0] - image.offsetWidth / 2, top: middle[1] - image.offsetHeight / 2 } : outer;
      const fit = style.objectFit === 'contain' ? Math.min(box.width / image.naturalWidth, box.height / image.naturalHeight) : 0;
      const [w, h] = fit ? [image.naturalWidth * fit, image.naturalHeight * fit] : [box.width, box.height];
      const shift = (value, room) => (value.endsWith('%') ? parseFloat(value) / 100 * room : parseFloat(value));
      const column = Math.floor((x - box.left - shift(place[0], box.width - w)) / w * canvas.width);
      const row = Math.floor((y - box.top - shift(place[1], box.height - h)) / h * canvas.height);
      return column >= 0 && row >= 0 && column < canvas.width && row < canvas.height && data[(row * canvas.width + column) * 4 + 3] > 110;
    } };
  });

  function look({ element, name, lines, colour, lettering }) {
    const count = lines().length;
    for (let index = 0; index < count; index += 1) {
      let rect = lines()[index];
      if (!rect || rect.width < 1 || rect.bottom + scrollY <= 0) continue;
      if (rect.top < 0 || rect.bottom > innerHeight) {
        scrollTo(0, rect.top + scrollY - innerHeight / 2);
        rect = lines()[index];
      }
      const seen = visible(rect, element);
      if (!seen) continue;
      if (rect.left < -3 || rect.right > width + 3) { problems.text.push(`${name} leaves the window`); break; }
      if (seen.right - seen.left < rect.width - 3 || seen.bottom - seen.top < rect.height * .7) { problems.text.push(`${name} is cut off by its box`); break; }

      // Letters are drawn inside the line box, so leave its edges out.
      const top = rect.top + rect.height * .18;
      const bottom = rect.bottom - rect.height * .18;
      const field = element.closest('.tile, .patch');
      let points = 0; let onFigure = 0; let onSeam = 0; let figure = null;
      for (let y = top; y <= bottom; y += Math.max(3, (bottom - top) / 4)) {
        for (let x = rect.left + 1; x < rect.right; x += 5) {
          if (x < 0 || y < 0 || x >= width || y >= innerHeight) continue;
          points += 1;
          if (field && !field.contains(document.elementFromPoint(x, y))) onSeam += 1;
          if (lettering) continue;
          const under = figures.find(entry => entry.opaque(x, y));
          if (!under) continue;
          for (const layer of document.elementsFromPoint(x, y)) {
            if (layer === under.image) { onFigure += 1; figure = under.image; break; }
            if (paints(layer)) break; // a slip of paper lies between the figure and the text
          }
        }
      }
      if (onSeam > points * .02) problems.seams.push(`${name} is cut by a seam (${Math.round(onSeam / points * 100)}%)`);
      if (onFigure > points * .02) problems.covered.push(`${name} meets the figure ${figure.getAttribute('src').split('/').pop()} (${Math.round(onFigure / points * 100)}%)`);

      const stack = document.elementsFromPoint((rect.left + rect.right) / 2, (rect.top + rect.bottom) / 2);
      const depth = stack.findIndex(layer => layer === element || layer.contains(element));
      const cover = stack.slice(0, Math.max(0, depth)).find(layer => !element.contains(layer) && paints(layer));
      if (cover) { problems.covered.push(`${name} is behind ${cover.className || cover.tagName}`); break; }
      const ground = stack.slice(Math.max(0, depth)).find(paints);
      if (!onFigure && ground) {
        const style = getComputedStyle(element);
        const large = lettering || parseFloat(style.fontSize) >= 24 || (parseFloat(style.fontSize) >= 18.66 && Number(style.fontWeight) >= 700);
        const ratio = contrast(rgba(colour()), rgba(paper(ground)));
        if (ratio < (large ? 3 : 4.5)) problems.contrast.push(`${name} has a contrast of ${ratio.toFixed(2)}`);
      }
    }
  }

  /* every visible line of text */
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const words = [];
  while (walker.nextNode()) {
    const node = walker.currentNode;
    const element = node.parentElement;
    if (!node.data.trim() || !element.checkVisibility()) continue;
    const range = document.createRange();
    range.selectNodeContents(node);
    const first = [...range.getClientRects()].find(rect => rect.width >= 1 && rect.bottom + scrollY > 0);
    if (!first || !visible(first, element)) continue;
    words.push(node.data.trim().replace(/\s+/g, ' '));
    const size = parseFloat(getComputedStyle(element).fontSize);
    if (size < (phone && element.closest('.bar') ? 15 : 16) - .01) problems.text.push(`${say(node.data)} is ${size.toFixed(1)}px`);
    look({ element, name: say(node.data), lines: () => [...range.getClientRects()], colour: () => getComputedStyle(element).color });
  }
  /* the paper letters */
  for (const letters of document.querySelectorAll('.snip')) {
    if (!letters.checkVisibility()) continue;
    const name = `the lettering of ${say(letters.closest('.snips').previousElementSibling?.textContent || letters.closest('a, h1, li')?.textContent || 'a word')}`;
    look({ element: letters.parentElement, name, lines: () => [letters.getBoundingClientRect()], colour: () => getComputedStyle(letters).fill, lettering: true });
  }
  scrollTo(0, 0);

  problems.targets.push(...targets());
  return { problems, words, links: [...document.querySelectorAll('a[href]')].filter(link => link.checkVisibility()).map(link => link.getAttribute('href')) };

  /** The part of a rectangle its scroll or clip containers leave visible. */
  function visible(rect, element) {
    let [left, top, right, bottom] = [rect.left, rect.top, rect.right, rect.bottom];
    for (let box = element; box && box !== document.body; box = box.parentElement) {
      const style = getComputedStyle(box);
      if (style.visibility === 'hidden' || Number(style.opacity) === 0) return null;
      if (style.overflowX === 'visible' && style.overflowY === 'visible') continue;
      const edge = box.getBoundingClientRect();
      [left, top, right, bottom] = [Math.max(left, edge.left), Math.max(top, edge.top), Math.min(right, edge.right), Math.min(bottom, edge.bottom)];
    }
    return right - left < 1.5 || bottom - top < 1.5 ? null : { left, top, right, bottom };
  }

  /** Things to press need 44px, or 44px of free room around their middle. */
  function targets() {
    const inSentence = link => link.tagName === 'A' && link.parentElement.matches('p, li, dd')
      && [...link.parentElement.childNodes].some(node => node.nodeType === 3 && node.data.trim());
    const all = [...document.querySelectorAll('a[href], button, summary, input')]
      .filter(element => element.checkVisibility() && !inSentence(element) && !element.matches('.skip-link'))
      .map(element => ({ element, box: visible(element.getBoundingClientRect(), element) })).filter(entry => entry.box)
      .map(entry => ({ ...entry, x: (entry.box.left + entry.box.right) / 2, y: (entry.box.top + entry.box.bottom) / 2, small: entry.box.bottom - entry.box.top < 43.5 }));
    const name = element => (element.textContent.trim() || element.getAttribute('aria-label') || element.tagName).replace(/\s+/g, ' ').slice(0, 28);
    return all.filter(entry => entry.small).flatMap(({ element, box, x, y }) => {
      const near = all.find(other => other.element !== element && (other.small
        ? Math.hypot(other.x - x, other.y - y) < 44
        : Math.hypot(Math.max(other.box.left - x, 0, x - other.box.right), Math.max(other.box.top - y, 0, y - other.box.bottom)) < 22));
      return near ? [`"${name(element)}" is only ${Math.round(box.bottom - box.top)}px high and close to "${name(near.element)}"`] : [];
    });
  }
}

/* ---------- opening pages ---------- */

/** Opens a page and keeps every error, failed request and request to another site. */
async function open(context, slug, size) {
  const page = await context.newPage();
  page.setDefaultTimeout(9000);
  const errors = [];
  page.on('pageerror', error => errors.push(`script error: ${error.message}`));
  page.on('console', message => { if (message.type() === 'error' && !/ERR_FAILED/.test(message.text())) errors.push(`console: ${message.text().slice(0, 160)}`); });
  page.on('response', response => { if (response.status() >= 400 && !(slug === '404' && response.url() === address('404'))) errors.push(`${response.status()} for ${response.url().replace(origin, '')}`); });
  page.on('request', request => { if (/^https?:/.test(request.url()) && !request.url().startsWith(`${origin}/`)) errors.push(`asks another site for ${new URL(request.url()).host}`); });
  await page.setViewportSize({ width: size[0], height: size[1] });
  await page.goto(address(slug), { waitUntil: 'load' });
  return { page, errors };
}

/** Lazy pictures, fonts and the scripts' first layout. */
const settle = page => page.evaluate(async () => {
  await document.fonts.ready;
  await Promise.all([...document.images].map(image => { image.loading = 'eager'; return image.decode().catch(() => {}); }));
  const broken = [...document.images].filter(image => !image.naturalWidth).map(image => `no picture at ${image.getAttribute('src')}`);
  await new Promise(resolve => { requestAnimationFrame(() => requestAnimationFrame(resolve)); });
  return broken;
});

const NAMES = { layout: 'one h1, no sideways scroll, short enough', text: 'text at least 16px and not cut off', contrast: 'text contrast', covered: 'text clear of the figures', seams: 'text inside its own field', targets: 'room to press' };
const seenWithScripts = new Map();

async function layout(contexts, slug, size) {
  const where = label(size);
  const { page, errors } = await open(contexts.plain, slug, size);
  try {
    const broken = await settle(page);
    const { problems, words, links } = await page.evaluate(measure, {
      phone: size[0] <= 480, tallest: TALLEST[where] || 0,
      oneWindow: slug === 'index' && (size === DESKTOP || HOME_SIZES.includes(size)),
    });
    if (size === DESKTOP) seenWithScripts.set(slug, { words, links });
    let clean = await check('no errors or failed requests', slug, where, () => [...new Set([...errors, ...broken])]);
    for (const [key, name] of Object.entries(NAMES)) clean = await check(name, slug, where, () => [...new Set(problems[key])]) && clean;
    if (!clean) await page.screenshot({ path: path.join(RESULTS, `${slug}-${where}.jpg`), type: 'jpeg', quality: 70, fullPage: true });
  } finally { await page.close(); }
}

/* ---------- behaviour ---------- */

async function withoutScripts(contexts, slug) {
  const { page } = await open(contexts.bare, slug, DESKTOP);
  try {
    await check('same links and texts without JavaScript', slug, 'no scripts', async () => {
      const bare = await page.evaluate(() => ({
        text: document.body.innerText.replace(/\s+/g, ' '),
        links: [...document.querySelectorAll('a[href]')].filter(link => link.checkVisibility()).map(link => link.getAttribute('href')),
        dead: [...document.querySelectorAll('a[data-film], a[data-tape]')].filter(link => !/\.(mp4|webm|mp3|m4a|wav)(#t=[\d.]+)?$|^https:/.test(link.getAttribute('href') || '')).map(link => link.textContent.trim()),
      }));
      const { words, links } = seenWithScripts.get(slug);
      return [
        ...links.filter(link => !bare.links.includes(link)).map(link => `the link ${link} is missing`),
        ...words.filter(text => !bare.text.includes(text) && !/ in Graz\. |^Copy$/.test(text)).map(text => `the text "${text.slice(0, 48)}" is missing`),
        ...bare.dead.map(text => `"${text}" opens nothing`),
      ];
    });
  } finally { await page.close(); }
}

async function reducedMotion(contexts, slug) {
  const { page } = await open(contexts.calm, slug, DESKTOP);
  try {
    await check('still with reduced motion', slug, 'reduced motion', async () => {
      const moving = () => page.evaluate(() => document.getAnimations().filter(entry => entry.playState !== 'finished')
        .map(entry => `${entry.animationName || entry.transitionProperty || 'an animation'} runs on ${entry.effect.target.getAttribute('class') || entry.effect.target.tagName.toLowerCase()}`));
      const problems = await moving();
      for (const selector of ['main a:has(.figure)', '.next', '[data-view="music"]', '[data-clock]', 'main [data-tape]', 'main a[data-film]']) {
        const target = page.locator(selector).first();
        if (!await target.isVisible().catch(() => false)) continue;
        await target.hover();
        problems.push(...await moving());
        if (/data-/.test(selector)) { await target.click(); problems.push(...await moving()); }
      }
      return [...new Set(problems)];
    });
  } finally { await page.close(); }
}

async function film(contexts, slug) {
  const { page } = await open(contexts.plain, slug, DESKTOP);
  try {
    const link = page.locator('main a[data-film]').first();
    if (!await link.count()) return;
    await check('film opens, plays, closes and gives the focus back', slug, label(DESKTOP), async () => {
      await link.click();
      const youtube = await link.getAttribute('data-youtube');
      if (youtube) {
        const source = await page.locator('dialog[open] iframe').getAttribute('src');
        if (!source.includes(`/embed/${youtube}`)) return [`the frame opens ${source}`];
        await page.locator('.cinema__close').focus(); // the keyboard cannot reach out of a blocked frame
      } else {
        await page.waitForFunction(() => document.querySelector('dialog[open] video')?.currentTime > .05);
      }
      await page.keyboard.press('Escape');
      await page.waitForFunction(() => !document.querySelector('dialog[open]'));
      const unloaded = page.waitForFunction(() => !document.querySelector('dialog video, dialog iframe'), null, { timeout: 2000 });
      return [
        ...expect(await unloaded.then(() => true, () => false), 'the film stays loaded after closing'),
        ...expect(await link.evaluate(element => document.activeElement === element), 'the focus does not return to the button'),
      ];
    });
  } finally { await page.close(); }
}

/** Every film and track on the page can be opened, not only the first one. */
async function media(contexts, slug) {
  const { page } = await open(contexts.plain, slug, DESKTOP);
  try {
    if (!await page.locator('main :is([data-film], [data-tape], a[href$=".mp4"])').count()) return;
    await check('every film and track loads', slug, label(DESKTOP), () => page.evaluate(async () => {
      const sources = [...document.querySelectorAll('main [data-film]:not([data-youtube]), main [data-tape]')].map(link => (link.dataset.srcE ? atob(link.dataset.srcE) : link.getAttribute('href')));
      const problems = await Promise.all([...new Set(sources)].map(source => new Promise(resolve => {
        const player = document.createElement('video');
        player.preload = 'metadata';
        player.onloadedmetadata = () => { player.removeAttribute('src'); player.load(); resolve(''); };
        player.onerror = () => resolve(`${source} does not play`);
        player.src = source;
      })));
      const bare = [...document.querySelectorAll('main a[href$=".mp4"]:not([data-film])')].map(link => `"${link.textContent.trim()}" opens a file instead of the cinema`);
      return [...problems.filter(Boolean), ...bare];
    }));
  } finally { await page.close(); }
}

async function tape(contexts, slug) {
  const { page } = await open(contexts.plain, slug, DESKTOP);
  try {
    const button = page.locator('main [data-tape]:visible').first();
    if (!await button.count()) return;
    await check('tape plays, pauses, seeks and closes', slug, label(DESKTOP), async () => {
      const audio = expression => page.evaluate(`(audio => ${expression})(window.checkedAudio)`);
      const toggle = page.locator('.deck__toggle');
      // Some sounds last two seconds. On a slow machine they would end before the
      // pause is pressed, and pressing after the end rightly plays them again.
      await audio('audio.loop = true');
      await button.click();
      await page.waitForFunction(() => window.checkedAudio?.currentTime > .05);
      const problems = expect(await toggle.getAttribute('aria-label') === 'Pause', 'the player does not offer to pause');
      await toggle.click();
      problems.push(...expect(await audio('audio.paused'), 'the player does not pause'));
      const box = await page.locator('.deck input').boundingBox();
      await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
      const place = await audio('audio.currentTime / audio.duration');
      problems.push(...expect(place > .4 && place < .6, `pressing the middle of the track goes to ${Math.round(place * 100)}%`));
      await toggle.click();
      await page.waitForFunction(() => !window.checkedAudio.paused);
      await page.locator('.deck__close').click();
      problems.push(...expect(await page.locator('.deck').count() === 0 && await audio('audio.paused'), 'closing does not stop the sound'));
      problems.push(...expect(await button.evaluate(element => document.activeElement === element), 'the focus does not return to the tape'));
      return problems;
    });
  } finally { await page.close(); }
}

async function openList(contexts) {
  for (const size of [DESKTOP, PHONE]) {
    const { page } = await open(contexts.plain, 'music', size);
    await check(NAMES.targets, 'music', `${label(size)}, list open`, async () => {
      await page.locator('summary').click();
      return (await page.evaluate(measure, { targetsOnly: true })).slice(0, 3);
    });
    await page.close();
  }
}

async function quilt(contexts) {
  const { page } = await open(contexts.plain, 'projects', DESKTOP);
  try {
    await check('projects are filtered by address and by click', 'projects', label(DESKTOP), async () => {
      const problems = [];
      const shown = () => page.locator('[data-quilt] > li:visible').count();
      const wanted = view => projects.filter(project => view === 'all' || project.did.includes(view)).length;
      for (const view of ['sound', 'music', 'code', 'all']) {
        await page.locator(`[data-view="${view}"]`).click();
        await page.waitForFunction(() => !('recut' in document.documentElement.dataset)); // the fields have slid into place
        problems.push(...expect(await shown() === wanted(view), `pressing ${view} shows ${await shown()} of ${wanted(view)}`));
      }
      for (const view of ['sound', 'music', 'code', 'nothing-like-this']) {
        await page.goto('about:blank');
        await page.goto(`${address('projects')}#${view}`);
        const count = wanted(['sound', 'music', 'code'].includes(view) ? view : 'all');
        problems.push(...expect(await shown() === count, `#${view} shows ${await shown()} of ${count}`));
      }
      return problems;
    });
  } finally { await page.close(); }
}

async function clock(contexts) {
  const { page } = await open(contexts.plain, 'contact', DESKTOP);
  try {
    await check('the clock shows the time in Graz', 'contact', label(DESKTOP), async () => {
      const time = () => new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Vienna', hour: 'numeric', minute: '2-digit', hourCycle: 'h23' }).format(new Date()).replace(/^0(?=\d)/, '');
      const before = time();
      const text = await page.locator('[data-clock-text]').textContent();
      return expect([before, time()].some(now => text.includes(` ${now} in Graz`)), `it says "${text}" at ${before}`);
    });
  } finally { await page.close(); }
}

/** Field to page and back, with the page change the browser really runs. */
async function moves(contexts) {
  for (const [name, context] of [['usual motion', contexts.plain], ['reduced motion', contexts.calm]]) {
    const { page, errors } = await open(context, 'projects', DESKTOP);
    await check('moving between pages works', 'projects', name, async () => {
      const { slug } = projects[0];
      await page.locator(`.patch[href="${slug}.html"]`).click();
      await page.waitForURL(address(slug));
      await page.waitForFunction(() => window.checkedMove !== undefined); // the page has been shown
      const { animated, unfolds } = await page.evaluate(() => ({ animated: window.checkedMove, unfolds: Boolean(document.documentElement.style.getPropertyValue('--from')) }));
      await page.waitForFunction(() => !('unfold' in document.documentElement.dataset));
      await page.goBack();
      await page.locator('.quilt').waitFor();
      // Chrome reports a page change it skips as an error; the page opens all the same.
      return [...errors.filter(error => !error.includes('ViewTransition opt-in')), ...expect(name === 'usual motion' || !animated, 'the page change is animated'), ...expect(name !== 'usual motion' || !animated || unfolds, 'the pressed field does not unfold')];
    });
    await page.close();
  }
}

/** The header looks the same on every page of one colour, so one of each is enough. */
function focusPages() {
  const colour = slug => projects.find(project => project.slug === slug)?.field || slug;
  return pages.map(page => page.slug).filter((slug, index, all) => all.findIndex(other => colour(other) === colour(slug)) === index);
}

/** Tabs through a page and compares each control with and without the focus. */
async function focus(contexts, slug, size) {
  const { page } = await open(contexts.calm, slug, size);
  try {
    await check('keyboard focus can be seen', slug, label(size), async () => {
      await settle(page);
      const wanted = await page.evaluate(() => {
        const list = [...document.querySelectorAll('.bar a, .sheet a, .views a, .skip-link')].filter(link => link.getClientRects().length);
        list.forEach((link, index) => { link.dataset.stop = index; });
        return list.map(link => (link.getAttribute('aria-label') || link.textContent).trim().replace(/\s+/g, ' ').slice(0, 40));
      });
      const problems = [];
      const reached = new Set();
      for (let step = 0; step < wanted.length + 6 && reached.size < wanted.length; step += 1) {
        await page.keyboard.press('Tab');
        const stop = await page.evaluate(() => {
          const element = document.activeElement;
          if (!element.dataset?.stop) return null;
          const box = element.getBoundingClientRect();
          return { index: Number(element.dataset.stop), left: box.left, top: box.top, right: box.right, bottom: box.bottom };
        });
        if (!stop) continue;
        reached.add(stop.index);
        const x = Math.max(0, stop.left - 12);
        const y = Math.max(0, stop.top - 12);
        const clip = { x, y, width: Math.min(size[0], stop.right + 12) - x, height: Math.min(size[1], stop.bottom + 12) - y };
        if (clip.width <= 0 || clip.height <= 0) { problems.push(`"${wanted[stop.index]}" is outside the window when it has the focus`); continue; }
        const focused = await page.screenshot({ clip });
        await page.evaluate(() => document.activeElement.blur());
        const plain = await page.screenshot({ clip });
        const changed = await contexts.compare(focused, plain);
        // A ring as long as the control and at least two pixels wide.
        if (changed < 2 * Math.min(clip.width, 160)) problems.push(`"${wanted[stop.index]}" looks the same with the focus (${changed} pixels differ)`);
      }
      wanted.forEach((name, index) => { if (!reached.has(index)) problems.push(`"${name}" cannot be reached with Tab`); });
      return problems;
    });
  } finally { await page.close(); }
}

/* ---------- all of it ---------- */

async function prepare(browser) {
  const plain = await browser.newContext({ reducedMotion: 'no-preference' });
  const calm = await browser.newContext({ reducedMotion: 'reduce' });
  const bare = await browser.newContext({ javaScriptEnabled: false });
  for (const context of [plain, calm, bare]) {
    await context.route(url => /^https?:$/.test(url.protocol) && url.origin !== origin, route => route.abort());
    await context.addInitScript(() => {
      const Original = window.Audio;
      window.Audio = function (...values) { window.checkedAudio = new Original(...values); return window.checkedAudio; };
      addEventListener('pagereveal', event => { window.checkedMove = Boolean(event.viewTransition); });
    });
  }
  // One spare page counts the pixels in which two pictures differ.
  const table = await (await browser.newContext()).newPage();
  const compare = (a, b) => table.evaluate(async pictures => {
    const [one, two] = await Promise.all(pictures.map(async data => {
      const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${data}`)).blob());
      const context = new OffscreenCanvas(image.width, image.height).getContext('2d');
      context.drawImage(image, 0, 0);
      return context.getImageData(0, 0, image.width, image.height).data;
    }));
    let changed = 0;
    for (let index = 0; index < one.length; index += 4) {
      if (Math.max(...[0, 1, 2].map(channel => Math.abs(one[index + channel] - two[index + channel]))) > 70) changed += 1;
    }
    return changed;
  }, [a, b].map(picture => picture.toString('base64')));
  return { plain, calm, bare, compare };
}

function report(seconds) {
  const wide = Math.max(...[...counts.keys()].map(name => name.length));
  console.log(`\n${'Check'.padEnd(wide)}  run  failed`);
  for (const [name, count] of counts) console.log(`${name.padEnd(wide)}  ${String(count.run).padStart(3)}  ${String(count.failed || '-').padStart(6)}`);
  // A problem of the header or the footer turns up everywhere: say it once.
  const slugsWith = problem => [...new Set(failures.filter(failure => failure.problem === problem).map(failure => failure.slug))];
  const shared = new Set(failures.map(failure => failure.problem).filter(problem => slugsWith(problem).length > 4));
  const byPlace = Map.groupBy(failures, ({ slug, problem }) => (shared.has(problem) ? 'many pages' : slug));
  for (const [place, list] of [...byPlace].sort((a, b) => (b[0] === 'many pages') - (a[0] === 'many pages') || b[1].length - a[1].length)) {
    console.log(`\n${place}`);
    for (const [problem, same] of Map.groupBy(list, failure => failure.problem)) {
      const where = [...new Set(same.map(entry => entry.where))].join(', ');
      console.log(`  ${problem}  [${place === 'many pages' ? `${slugsWith(problem).length} pages, ` : ''}${where}]`);
    }
  }
  fs.writeFileSync(path.join(RESULTS, 'report.json'), JSON.stringify({ seconds, checks: Object.fromEntries(counts), failures }, null, 2));
  console.log(`\n${pages.length} pages, ${[...counts.values()].reduce((sum, count) => sum + count.run, 0)} checks, ${failures.length} problems, ${seconds} s`);
}

async function main() {
  const started = Date.now();
  const unknown = only.filter(slug => !config.pages.some(page => page.slug === slug));
  if (unknown.length) throw new Error(`Unknown page: ${unknown.join(', ')}`);
  const dist = path.resolve(process.env.PORTFOLIO_DIST || path.join(ROOT, 'dist'));
  if (!fs.existsSync(path.join(dist, 'index.html'))) throw new Error(`No built site in ${dist}. Run npm run build first.`);
  fs.rmSync(RESULTS, { recursive: true, force: true });
  fs.mkdirSync(RESULTS, { recursive: true });
  const server = createPreviewServer(dist).listen(0, '127.0.0.1');
  await once(server, 'listening');
  origin = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ channel: process.env.PORTFOLIO_BROWSER || undefined, args: ['--mute-audio'] });
  try {
    const contexts = await prepare(browser);
    const has = slug => pages.some(page => page.slug === slug);
    const jobs = [
      ...pages.flatMap(({ slug }) => [
        async () => { await layout(contexts, slug, DESKTOP); await withoutScripts(contexts, slug); },
        ...SIZES.slice(1).map(size => () => layout(contexts, slug, size)),
        () => reducedMotion(contexts, slug),
        () => film(contexts, slug),
        () => media(contexts, slug),
        () => tape(contexts, slug),
      ]),
      ...focusPages().map(slug => () => focus(contexts, slug, DESKTOP)),
      ...(has('index') ? [...HOME_SIZES.map(size => () => layout(contexts, 'index', size)), () => focus(contexts, 'index', PHONE)] : []),
      ...(has('projects') ? [() => quilt(contexts), () => moves(contexts)] : []),
      ...(has('contact') ? [() => clock(contexts)] : []),
      ...(has('music') ? [() => openList(contexts)] : []),
    ];
    await Promise.all(Array.from({ length: Number(process.env.PORTFOLIO_WORKERS) || 4 }, async () => {
      for (let job = jobs.shift(); job; job = jobs.shift()) await job();
    }));
  } finally {
    await browser.close();
    server.closeAllConnections();
    server.close();
  }
  report(((Date.now() - started) / 1000).toFixed(1));
  if (failures.length) process.exitCode = 1;
}

main().catch(error => { console.error(error.message); process.exitCode = 1; });
