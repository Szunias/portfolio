'use strict';

// Optional real-browser QA. Reuses the isolated Playwright installation from
// home-layout.yml; npm test and the static build remain dependency-free.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { setTimeout: delay } = require('node:timers/promises');
const { chromium } = require('playwright');
const { pages } = require('../site.config.cjs');

const root = path.resolve(__dirname, '..');
const output = path.join(root, 'layout-results');
const origin = 'http://127.0.0.1:4174';
const results = [];
fs.mkdirSync(output, { recursive: true });

function address(page) {
  return origin + '/' + (page.slug === 'index' ? '' : page.slug + '.html');
}

async function settle(page) {
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
}

async function ready(server) {
  for (let attempt = 0; attempt < 100; attempt++) {
    if (server.exitCode !== null) throw new Error('Preview server exited before becoming ready');
    try {
      if ((await fetch(origin, { signal: AbortSignal.timeout(1000) })).ok) return;
    } catch { /* The child has not bound its port yet. */ }
    await delay(100);
  }
  throw new Error('Preview server did not become ready');
}

async function record(check, run) {
  try {
    const detail = await run();
    results.push({ ...check, passed: true, ...detail });
  } catch (error) {
    results.push({ ...check, passed: false, error: error.stack || String(error) });
  }
}

async function smoke(context, entry, width) {
  const page = await context.newPage();
  const errors = [];
  const missing = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', response => {
    if (response.url().startsWith(origin + '/') && response.status() >= 400) {
      missing.push({ url: response.url(), status: response.status() });
    }
  });
  try {
    await page.setViewportSize({ width, height: 900 });
    const response = await page.goto(address(entry), { waitUntil: 'load' });
    assert.ok(response && response.ok(), 'The registered HTML route must load');
    await page.evaluate(() => {
      document.querySelectorAll('img[loading="lazy"]').forEach(img => { img.loading = 'eager'; });
    });
    await page.waitForFunction(() => Array.from(document.images).every(img => img.complete));
    const broken = await page.evaluate(() => Array.from(document.images).filter(img => !img.naturalWidth).map(img => img.currentSrc || img.src));
    assert.deepEqual(broken, [], 'Every referenced image must load');
    await page.evaluate(async () => { await document.fonts.ready; });
    await settle(page);
    const geometry = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      document: document.documentElement.scrollWidth,
    }));
    assert.ok(geometry.document <= geometry.viewport + 1, 'The document overflows horizontally: ' + JSON.stringify(geometry));
    assert.deepEqual(missing, [], 'Local assets returned HTTP errors');
    assert.deepEqual(errors, [], 'Browser scripts emitted runtime errors');
    return geometry;
  } finally {
    await page.close();
  }
}

async function projectMotion(context, entry, width) {
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  try {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto(address(entry), { waitUntil: 'load' });
    await page.evaluate(async () => { await document.fonts.ready; });
    assert.ok(await page.locator('[data-reveal]').count(), 'The reveal check needs actual project media');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.waitForFunction(() => Array.from(document.querySelectorAll('[data-reveal]')).every(el => el.classList.contains('is-in')));
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await settle(page);
    assert.equal(await page.locator('[data-reveal]:not(.is-in)').count(), 0, 'Restoring motion must not hide revealed content');
    assert.deepEqual(errors, [], 'Motion preference changes emitted runtime errors');
    return { reducedMotion: true };
  } finally {
    await page.close();
  }
}

async function clockMotion(context, entry, width) {
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  try {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto(address(entry), { waitUntil: 'load' });
    const second = page.locator('[data-hand="second"]');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.waitForFunction(() => document.querySelector('[data-hand="second"]').getAttribute('visibility') === 'hidden');
    if (entry.js.includes('contact-clock')) {
      const dial = page.locator('.ck__dial');
      // contact.html's two-line caption; the contact-wind review page keeps [data-cap-preview].
      const where = page.locator('[data-cap-where]');
      const twoLine = await where.count() > 0;
      await dial.focus();
      await page.keyboard.press('ArrowRight');
      assert.equal(await dial.getAttribute('aria-valuenow'), '1');
      assert.match(await dial.getAttribute('aria-valuetext'), / in Graz, in 1 hour, (day|dawn|dusk|night)$/);
      if (twoLine) assert.match(await where.textContent(), /^in 1 h · (day|dawn|dusk|night)$/);
      await page.keyboard.press('Home');
      assert.equal(await dial.getAttribute('aria-valuenow'), '0');
      assert.equal(await page.locator('[data-cap-preview]').isVisible(), false);
      if (twoLine) assert.equal(await where.textContent(), 'Graz, Austria');
    }
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.waitForFunction(() => !document.querySelector('[data-hand="second"]').hasAttribute('visibility'));
    assert.equal(await second.getAttribute('visibility'), null);
    assert.deepEqual(errors, [], 'Clock interaction emitted runtime errors');
    return { reducedMotion: true, keyboard: entry.js.includes('contact-clock') };
  } finally {
    await page.close();
  }
}

// A deterministic PCM fixture exercises decoding and the real Web Audio graph
// without depending on leading silence, track length or a particular MP3 codec.
function testTone() {
  const rate = 16000;
  const samples = rate * 20;
  const wav = Buffer.alloc(44 + samples * 2);
  wav.write('RIFF');
  wav.writeUInt32LE(wav.length - 8, 4);
  wav.write('WAVEfmt ', 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(rate, 24);
  wav.writeUInt32LE(rate * 2, 28);
  wav.writeUInt16LE(2, 32);
  wav.writeUInt16LE(16, 34);
  wav.write('data', 36);
  wav.writeUInt32LE(samples * 2, 40);
  for (let i = 0; i < samples; i++) wav.writeInt16LE(Math.round(4000 * Math.sin(2 * Math.PI * 440 * i / rate)), 44 + i * 2);
  return wav;
}

async function musicPlayback(context, entry, width) {
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  try {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    const tone = testTone();
    let requests = 0;
    await page.route('**/*.{m4a,mp3}', route => {
      requests++;
      return route.fulfill({ contentType: 'audio/wav', body: tone });
    });
    await page.addInitScript(() => {
      const NativeAudioContext = window.AudioContext;
      const qa = window.__musicAudioQA = { contexts: [], sources: 0, destinationConnections: 0, reads: 0, nonzero: false };
      window.AudioContext = class extends NativeAudioContext {
        constructor(options) { super(options); qa.contexts.push(this); }
        createMediaElementSource(audio) {
          const source = super.createMediaElementSource(audio);
          qa.sources++;
          const connect = source.connect.bind(source);
          source.connect = (...args) => {
            const result = connect(...args);
            if (args[0] === this.destination) qa.destinationConnections++;
            return result;
          };
          return source;
        }
        createAnalyser() {
          const analyser = super.createAnalyser();
          const read = analyser.getByteFrequencyData.bind(analyser);
          analyser.getByteFrequencyData = bins => {
            read(bins);
            qa.reads++;
            qa.nonzero ||= bins.some(value => value > 0);
          };
          return analyser;
        }
      };
    });
    await page.goto(address(entry), { waitUntil: 'load' });
    assert.equal(requests, 0, 'No music download before Play');
    await page.locator('[data-featured-track]').first().click();
    const spectrum = page.locator('.stage__spectrum');
    await spectrum.scrollIntoViewIfNeeded();
    await page.waitForFunction(() => {
      const audio = document.querySelector('[data-music-audio]');
      return !audio.paused && audio.currentTime > 0 && window.__musicAudioQA.nonzero;
    });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await settle(page);
    const stoppedAt = await page.evaluate(() => ({ reads: window.__musicAudioQA.reads, time: document.querySelector('[data-music-audio]').currentTime }));
    await page.waitForFunction(time => document.querySelector('[data-music-audio]').currentTime > time + 0.1, stoppedAt.time);
    assert.equal(await page.evaluate(() => window.__musicAudioQA.reads), stoppedAt.reads, 'Reduced motion stops drawing while audio advances');
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.waitForFunction(reads => window.__musicAudioQA.reads > reads, stoppedAt.reads);
    const transport = page.locator('#playerBar [data-player="play"]');
    await transport.click();
    await page.waitForFunction(() => document.querySelector('[data-music-audio]').paused);
    // Model a context suspended by the browser while keeping native Web Audio.
    await page.evaluate(() => window.__musicAudioQA.contexts[0].suspend());
    await transport.click();
    await page.waitForFunction(() => !document.querySelector('[data-music-audio]').paused && window.__musicAudioQA.contexts[0].state === 'running');
    const graph = await page.evaluate(() => ({ sources: window.__musicAudioQA.sources,
      destinationConnections: window.__musicAudioQA.destinationConnections, nonzero: window.__musicAudioQA.nonzero }));
    assert.deepEqual(graph, { sources: 1, destinationConnections: 1, nonzero: true });
    assert.deepEqual(errors, [], 'Music playback emitted runtime errors');
    return graph;
  } finally {
    await page.close();
  }
}

// Use a fresh page per interaction. The project checks never require YouTube
// to respond, and the optional Chrome suite decodes the deployed media files.
async function playerCheck(context, slug, check) {
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  try {
    await page.setViewportSize({ width: 320, height: 640 });
    const details = await check(page, address({ slug }));
    assert.deepEqual(errors, [], slug + ' emitted runtime errors');
    return details;
  } finally {
    await page.close();
  }
}

async function projectDetails(page, url) {
  await page.goto(url);
  const disclosure = page.locator('details.ft-details').first();
  const summary = disclosure.locator('summary').first();
  assert.equal(await disclosure.evaluate(el => el.open), false);
  await summary.press('Enter');
  assert.equal(await disclosure.evaluate(el => el.open), true);
  await summary.press('Space');
  assert.equal(await disclosure.evaluate(el => el.open), false);
  if (url.includes('autotrim')) {
    await page.goto(url + '#at-release-title');
    await page.locator('#at-release-title').waitFor({ state: 'visible' });
    assert.equal(await disclosure.evaluate(el => el.open), true);
  }
}

async function musicArchive(page, url) {
  await page.route('**/*.{m4a,mp3}', route => route.fulfill({ contentType: 'audio/wav', body: testTone() }));
  // Other music routes in this context can leave a different saved selection.
  await page.addInitScript(() => localStorage.removeItem('music-player-v2'));
  await page.goto(url);
  const film = page.locator('.now__film');
  assert.ok(await film.isVisible(), 'The film link is available before playback');
  assert.equal(await film.getAttribute('href'), 'frankenstahl.html');
  assert.equal(await page.locator('.now__name').innerText(), 'Frankenstahl');
  await page.locator('[data-featured-track]').first().click();
  const search = page.locator('#track-search');
  const results = page.locator('[data-catalog-track]:visible');
  assert.equal(await search.isVisible(), false);
  assert.equal(await results.count(), 0);
  await page.locator('.room__jump').press('Enter');
  await search.waitFor({ state: 'visible' });
  const total = await results.count();
  assert.equal(total, require('../src/data/music-tracks.json').tracks.length);
  assert.equal(await results.first().getAttribute('data-catalog-track'), 'Frankenstahl');
  await page.keyboard.press('Tab');
  assert.ok(await search.evaluate(el => el === document.activeElement));
  await search.fill('2026 walter');
  assert.equal(await results.count(), 1);
  assert.match(await results.first().innerText(), /Walter/);
  await search.fill('no matching title');
  assert.equal(await results.count(), 0);
  assert.match(await page.locator('#track-count').innerText(), /No matches/);
  await search.fill('ca plane');
  assert.equal(await results.count(), 1, 'Search ignores diacritics');
  await search.fill('');
  assert.equal(await results.count(), total);
  await page.locator('.library--shelf .music-skip').press('Enter');
  assert.ok(await page.locator('#playerBar').evaluate(el => el === document.activeElement));
  const next = page.locator('#playerBar [data-player="next"]');
  await next.click();
  const active = page.locator('[data-featured-track][aria-current="true"]');
  assert.match(await active.innerText(), /Breakbeat Inspiracja/);
  assert.equal(await film.isVisible(), false);
  await next.click();
  assert.match(await active.innerText(), /Walter/);
  assert.equal(await film.getAttribute('href'), 'ifmc.html');
  await next.click();
  assert.match(await active.innerText(), /Clapping/);
  await search.fill('Ray');
  await next.click();
  assert.match(await active.innerText(), /Richter/, 'Search preserves the selected queue');
  await page.locator('#playerBar [data-player="prev"]').click();
  assert.match(await active.innerText(), /Clapping/);
  return { total };
}

async function musicOrder(page, url) {
  await page.route('**/*.{m4a,mp3}', route => route.fulfill({ contentType: 'audio/wav', body: testTone() }));
  await page.goto(url);
  const rows = page.locator('[data-featured-track]');
  const names = await rows.evaluateAll(nodes => nodes.map(n => n.dataset.featuredTrack));
  const active = () => page.locator('[data-featured-track].active').getAttribute('data-featured-track');
  await rows.first().click();
  assert.equal(await active(), names[0]);
  await page.locator('#playerBar [data-player="next"]').click();
  assert.equal(await active(), names[1]);
  await page.reload();
  assert.equal(await active(), names[1], 'The saved selection restores in set order');
  await page.locator('#playerBar [data-player="next"]').click();
  assert.equal(await active(), names[2]);
  return { order: names.slice(0, 3) };
}

async function galleryFocus(page, url) {
  await page.goto(url);
  const opener = page.locator('[data-image-group] [data-image-zoom]').first();
  await opener.click();
  for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Escape');
  await page.waitForSelector('.image-viewer[open]', { state: 'detached' });
  await settle(page);
  assert.ok(await opener.evaluate(el => {
    const rect = el.getBoundingClientRect();
    return document.activeElement === el && rect.bottom > 0 && rect.top < innerHeight;
  }), 'Closing a gallery should focus the visible opener');
}

async function projectPlayback(page, url) {
  const tone = testTone();
  await page.route('**/*.{m4a,mp3}', route => route.fulfill({ contentType: 'audio/wav', body: tone }));
  await page.goto(url);
  await page.locator('[data-play]').first().click();
  await page.waitForFunction(() => document.querySelector('audio').currentTime > 0.3);
  const before = await page.locator('[data-time]').first().textContent();
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.waitForFunction(old => document.querySelector('[data-time]').textContent !== old, before);
  await page.locator('[data-ft-play]').first().press('Space');
  await page.locator('[data-ft-stage] iframe').waitFor();
  assert.ok(await page.locator('audio').first().evaluate(audio => audio.paused));
}

async function reelScroll(page, url) {
  for (const reducedMotion of ['reduce', 'no-preference']) {
    await page.emulateMedia({ reducedMotion });
    await page.goto(url);
    await page.locator('[data-showreel-play]').click();
    await page.waitForFunction(() => {
      const film = document.querySelector('.hero__film');
      return !film.paused && film.currentTime > 0;
    });
    const panel = page.locator('#work');
    const before = await panel.evaluate(el => {
      el.scrollIntoView({ behavior: 'instant' });
      return el.getBoundingClientRect().top;
    });
    await page.waitForSelector('.hero.is-started', { state: 'detached' });
    await settle(page);
    assert.ok(await page.locator('.hero__film').evaluate(film => film.paused));
    const after = await panel.evaluate(el => el.getBoundingClientRect().top);
    assert.ok(Math.abs(after - before) <= 1, 'Closing the film must leave Projects in place');
  }
}

async function prologuePlayback(page, url) {
  await page.goto(url);
  assert.equal(await page.locator('main audio').count(), 0);
  const figure = page.locator('#dsa-prologue');
  assert.equal(await figure.locator('figcaption a').getAttribute('href'), 'https://www.youtube.com/watch?v=qNru3_StDis');
  const film = figure.locator('video');
  assert.ok(await film.evaluate(video => video.paused && video.preload === 'none'));
  await page.locator('.dsa .ft-watch').press('Enter');
  await settle(page);
  assert.equal(await figure.locator('.local-video__launch').count(), 0);
  assert.ok(await film.evaluate(video => video === document.activeElement), 'Keyboard remains on the prologue');
  assert.ok(await film.evaluate(video => video.controls && !video.muted));
  if (process.env.PORTFOLIO_BROWSER === 'chrome') {
    await page.waitForFunction(() => {
      const video = document.querySelector('#dsa-prologue video');
      return !video.paused && video.currentTime > 0.3 && video.videoWidth > 0;
    });
    assert.equal(await film.evaluate(video => Math.round(video.duration)), 61);
    await page.reload();
    await figure.locator('.local-video__launch').press('Enter');
    await page.waitForFunction(() => document.querySelector('#dsa-prologue video').currentTime > 0.1);
  }
}

async function projectFailure(page, url) {
  await page.route('**/*.{m4a,mp3}', route => route.abort());
  await page.goto(url);
  await page.locator('[data-play], .ray-theme__btn').first().click();
  const fallback = page.locator('[role="alert"] a');
  await fallback.waitFor();
  assert.equal(await fallback.evaluate(link => link.href), await page.locator('audio').first().evaluate(audio => audio.src));
}

async function realMusic(page, url) {
  await page.goto(url);
  const files = ['assets/frankenstahl/music.mp3', 'assets/music/breakbeat-inspiracja.mp3', 'old/public/assets/audio/tracks-normalized/IFMC-Walter.normalized.m4a'];
  for (const [index, file] of files.entries()) {
    await page.locator('[data-featured-track]').nth(index).click();
    await page.waitForFunction(src => {
      const audio = document.querySelector('[data-music-audio]');
      return audio.currentSrc.endsWith(src) && audio.currentTime > 0 && !audio.paused;
    }, file);
  }
  return { files };
}

async function mixSwitch(page, url) {
  // Hold the real decoder promises open, including the speculative loads.
  // Source start/stop probes distinguish a silent picture from a working mix.
  await page.addInitScript(() => {
    const qa = window.mixQA = { release: [], starts: 0 };
    const decode = AudioContext.prototype.decodeAudioData;
    AudioContext.prototype.decodeAudioData = function (...args) {
      const result = decode.apply(this, args);
      if (!qa.starts) return result;
      return result.then(buffer => new Promise(resolve => qa.release.push(() => resolve(buffer))));
    };
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      qa.starts++;
      return start.apply(this, args);
    };
  });
  await page.goto(url);
  await page.locator('[data-ft-play]').first().click();
  await page.waitForFunction(() => window.mixQA.release.length === 2 && document.querySelector('video').currentTime > 0);
  const video = page.locator('.ft-hero__film');
  const play = page.locator('.mix-play');
  await page.locator('[data-track="fx"]').click();
  assert.ok(await video.evaluate(v => v.paused), 'Hold the picture for pending effects');
  assert.match(await page.locator('.mix-info').textContent(), /Loading/);
  await page.locator('[data-track="music"]').click();
  assert.ok(await video.evaluate(v => v.paused));
  await play.click();
  const starts = await page.evaluate(() => {
    window.mixQA.release.forEach(release => release());
    return window.mixQA.starts;
  });
  await settle(page);
  assert.equal(await page.evaluate(() => window.mixQA.starts), starts, 'No stale soundtrack after Pause');
  assert.ok(await video.evaluate(v => v.paused));
  await play.click();
  await page.waitForFunction(count => window.mixQA.starts > count && !document.querySelector('video').paused, starts);
  await video.evaluate(v => v.pause());
  await page.locator('.mix-play[aria-label="Play"]').waitFor();
  await play.click();
  await page.waitForFunction(() => !document.querySelector('video').paused);
}

async function main() {
  const server = spawn(process.execPath, ['scripts/serve-dist.cjs'], {
    cwd: root, env: { ...process.env, PORT: '4174' }, stdio: ['ignore', 'pipe', 'pipe'],
  });
  let serverError;
  server.on('error', error => { serverError = error; });
  const log = fs.createWriteStream(path.join(output, 'site-interactions-preview.log'));
  server.stdout.pipe(log, { end: false });
  server.stderr.pipe(log, { end: false });
  let browser;
  try {
    await ready(server);
    if (serverError) throw serverError;
    browser = await chromium.launch({ channel: process.env.PORTFOLIO_BROWSER || undefined, args: ['--mute-audio'] });
    // Graz time: contact.html adds the visitor's own clock to the dial's text
    // on any other zone (a UTC runner), and the clock checks read Graz only.
    const context = await browser.newContext({ reducedMotion: 'reduce', timezoneId: 'Europe/Vienna' });
    context.setDefaultTimeout(10000);
    // A local regression check must not depend on third-party availability.
    // Deliberately launched external embeds are outside this smoke test.
    await context.route('**/*', route => {
      const url = new URL(route.request().url());
      return url.origin === origin || url.protocol === 'data:' ? route.continue() : route.abort();
    });
    for (const entry of pages) {
      for (const width of [320, 1440]) {
        await record({ check: 'route smoke', page: entry.slug, width }, () => smoke(context, entry, width));
      }
    }
    // Exercise only features that are actually present in registered pages.
    const projects = pages.filter(entry => (entry.js || []).includes('cine') &&
      /\bdata-reveal\b/.test(fs.readFileSync(path.join(root, 'src/pages', entry.slug + '.html'), 'utf8')));
    // Project pages now own their motion; skip the reveal check, visibly, once no page uses it.
    if (!projects.length) results.push({ check: 'project motion', passed: true, skipped: 'no registered page uses data-reveal' });
    for (const width of [320, 1440]) {
      for (const entry of projects) {
        await record({ check: 'project motion', page: entry.slug, width }, () => projectMotion(context, entry, width));
      }
      for (const entry of pages.filter(entry => (entry.js || []).some(script => script === 'contact-clock' || script === 'contact-time'))) {
        await record({ check: 'clock motion', page: entry.slug, width }, () => clockMotion(context, entry, width));
      }
      for (const entry of pages.filter(entry => entry.js.includes('music-visualizer'))) {
        await record({ check: 'music playback', page: entry.slug, width }, () => musicPlayback(context, entry, width));
      }
    }
    const checks = [
      ['music archive and keyboard shortcuts', 'music', musicArchive],
      ...['transientica', 'audioq', 'autotrim'].map(slug => ['technical details', slug, projectDetails]),
      ['gallery focus', 'frankenstahl', galleryFocus],
      ['score motion, keyboard and exclusive audio', 'ifmc', projectPlayback],
      ['DSA prologue playback and YouTube link', 'dark-side-approaching', prologuePlayback],
      ['score failure', 'ifmc', projectFailure],
      ['theme failure', 'ray', projectFailure],
    ];
    for (const entry of pages.filter(page => page.layout === 'music')) {
      checks.push(['music order', entry.slug, musicOrder]);
    }
    if (process.env.PORTFOLIO_BROWSER) {
      checks.push(['slow mix switch', 'frankenstahl', mixSwitch], ['real music codec', 'music', realMusic]);
    } else {
      results.push({ check: 'H.264 and AAC playback', passed: true, skipped: 'Set PORTFOLIO_BROWSER=chrome for native codec checks' });
    }
    if (process.env.PORTFOLIO_BROWSER === 'chrome') checks.push(['reel scroll and pause', 'index', reelScroll]);
    for (const [check, slug, run] of checks) {
      await record({ check, page: slug, width: 320 }, () => playerCheck(context, slug, run));
    }
    assert.equal(results.filter(result => !result.passed).length, 0, 'Browser checks failed; see site-interactions-report.json');
  } finally {
    if (browser) await browser.close();
    server.kill();
    log.end();
    fs.writeFileSync(path.join(output, 'site-interactions-report.json'), JSON.stringify(results, null, 2));
  }
}

main().then(() => console.log(JSON.stringify(results, null, 2))).catch(error => {
  fs.writeFileSync(path.join(output, 'site-interactions-failure.txt'), error.stack || String(error));
  console.error(error);
  console.error(JSON.stringify(results.filter(result => !result.passed), null, 2));
  process.exitCode = 1;
});
