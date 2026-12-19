'use strict';

// Optional browser QA, separate from the zero-dependency site build.
// After npm run build, install playwright@1.63.0 in a temporary prefix and set
// NODE_PATH to that prefix's node_modules. The CI workflow shows the commands.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { setTimeout: delay } = require('node:timers/promises');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..');
const output = path.join(root, 'layout-results');
const origin = 'http://127.0.0.1:4173';
const widths = [320, 375, 640, 768, 899, 900, 1024, 1199, 1200, 1440, 1920];
const chapterSelector = '[data-showreel] .hero-reel__chapters button[data-showreel-cue]';
const results = [];
fs.mkdirSync(output, { recursive: true });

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

async function loadImages(page) {
  await page.evaluate(() => {
    document.querySelectorAll('img[loading="lazy"]').forEach((img) => { img.loading = 'eager'; });
  });
  await page.waitForFunction(() => Array.from(document.images).every((img) => img.complete), null, { timeout: 15000 });
  const broken = await page.evaluate(() => Array.from(document.images).filter((img) => !img.naturalWidth).map((img) => img.currentSrc || img.src));
  assert.deepEqual(broken, [], 'Every referenced image must load');
  await page.evaluate(async () => {
    await Promise.all(Array.from(document.images, (img) => img.decode()));
    await document.fonts.ready;
  });
}

async function assertTextFits(page, selector) {
  const overflow = await page.locator(selector).evaluateAll((roots) => {
    const issues = [];
    for (const root of roots) {
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) {
        const node = walker.currentNode;
        if (!node.textContent.trim() || !node.parentElement.checkVisibility()) continue;
        const range = document.createRange();
        range.selectNodeContents(node);
        for (const rect of range.getClientRects()) {
          if (rect.width && (rect.left < -1 || rect.right > innerWidth + 1)) {
            issues.push(node.textContent.trim().slice(0, 100));
            break;
          }
        }
      }
    }
    return issues;
  });
  assert.deepEqual(overflow, [], 'Text extends beyond the viewport');
}

async function recordEvidence(page, name) {
  await page.mouse.move(0, 0);
  const frames = await page.locator('.wcard__media img:visible').evaluateAll(images => images.map(img => {
    const { width, height } = img.getBoundingClientRect();
    return width >= 70 && height >= 40 && img.naturalWidth > 0;
  }));
  assert.ok(frames.every(Boolean), 'Every thumbnail has decoded and occupies a visible frame');
  if (frames.length) {
    await page.locator('#work').evaluate(el => el.scrollIntoView({ behavior: 'instant' }));
    await page.screenshot({ path: path.join(output, name + '-projects.png'), animations: 'disabled' });
  }
  await page.evaluate(() => {
    document.activeElement?.blur();
    window.scrollTo({ top: 0, behavior: 'instant' });
    return new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });
  await page.screenshot({ path: path.join(output, `${name}.png`), fullPage: true, animations: 'disabled' });
}

async function main() {
  const server = spawn(process.execPath, ['scripts/serve-dist.cjs'], {
    cwd: root, env: { ...process.env, PORT: '4173' }, stdio: ['ignore', 'pipe', 'pipe'],
  });
  let serverError;
  server.on('error', (error) => { serverError = error; });
  const log = fs.createWriteStream(path.join(output, 'preview.log'));
  server.stdout.pipe(log, { end: false });
  server.stderr.pipe(log, { end: false });
  let browser;
  try {
    await ready(server);
    if (serverError) throw serverError;
    browser = await chromium.launch({ channel: process.env.PORTFOLIO_BROWSER || undefined, args: ['--mute-audio'] });
    const context = await browser.newContext({ reducedMotion: 'reduce', permissions: ['clipboard-read', 'clipboard-write'] });
    const page = await context.newPage();
    page.setDefaultTimeout(10000);
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    for (const width of widths) {
      await page.setViewportSize({ width, height: 1000 });
      await page.goto(origin, { waitUntil: 'load' });
      await loadImages(page);
      await assertTextFits(page, '.hero__editorial, #work, #about, #contact');
      assert.equal(await page.locator('a.prow--featured').count(), 8);
      const rows = page.locator('.wgrid > li:not([hidden])');
      assert.deepEqual(await rows.evaluateAll(items => items.map(row => row.querySelector('a').getAttribute('href'))),
        ['dark-side-approaching.html', 'hushabye.html', 'frankenstahl.html', 'autotrim.html', 'shadowframes.html', 'ai-audio-research.html']);
      const more = page.locator('.work-more');
      assert.equal(await more.getAttribute('aria-expanded'), 'false');
      await more.press('Enter');
      assert.equal(await rows.count(), 19);
      assert.equal(await more.getAttribute('aria-expanded'), 'true');
      assert.equal(await rows.nth(6).locator('a').evaluate(a => a === document.activeElement), true);
      assert.equal(await page.evaluate(() => location.hash), '#all');
      await assertTextFits(page, '.work-browser');
      await more.press('Space');
      assert.equal(await rows.count(), 6);
      assert.equal(await page.locator('[data-filter=work]').evaluate(button => button === document.activeElement), true);
      assert.equal(await page.getByRole('link', { name: 'Frankenstahl Animation Workshop 2026', exact: true }).isVisible(), true);
      assert.equal(await page.getByRole('link', { name: 'Dark Side Approaching Horror game', exact: true }).isVisible(), true);
      assert.equal(await page.locator('.work-stage').isVisible(), width >= 900);
      for (const [kind, size] of [['games', 10], ['film', 6], ['tools', 3], ['work', 6]]) {
        const button = page.locator('[data-filter="' + kind + '"]');
        await button.focus();
        await page.keyboard.press('Enter');
        assert.equal(await rows.count(), size);
        assert.equal(await button.getAttribute('aria-pressed'), 'true');
        assert.equal(await page.locator('[data-filter][aria-pressed="true"]').count(), 1);
        assert.equal(await page.locator('.work-browser').evaluate(el => el.getAnimations().length), 0, 'Respect reduced motion');
        await assertTextFits(page, '.work-browser');
        if (width >= 900) {
          const last = rows.last();
          await last.locator('a').focus();
          assert.equal(await page.locator('.stage-title').innerText(), await last.locator('.wcard__name').innerText());
        }
      }
      assert.equal(await page.locator('.wcard video[src]').count(), 0);
      assert.equal(await page.locator('a.prow--tool').count(), 3);
      // The music card shows no cover art, only the three tracks that open the set list.
      assert.equal(await page.locator('.music-cta img').count(), 0);
      assert.deepEqual(await page.locator('.music-cta__list li').evaluateAll((items) => items.map((item) => item.textContent.replace(/\s+/g, ' ').trim())),
        ['Frankenstahl Animation Workshop 2026', 'Breakbeat Inspiracja Breakbeat at 160 BPM', 'Walter Wordless animation, IFMC Winter 2025']);
      assert.equal(await page.locator('a.archive-project-link').count(), 8);
      assert.equal(await page.locator('.wcard a a, .wcard a button, .music-cta__link a, .music-cta__link button').count(), 0, 'Feature links must not contain interactive descendants');
      const geometry = await page.evaluate(() => {
        const style = (s) => getComputedStyle(document.querySelector(s));
        const columns = (s) => style(s).gridTemplateColumns.split(' ').length;
        return {
          projectColumns: columns('.work-browser'),
          musicColumns: columns('.music-cta__link'),
          panelBottomPadding: style('.panel__inner').paddingBottom,
        };
      });
      assert.equal(geometry.projectColumns, width >= 900 ? 2 : 1);
      assert.equal(geometry.musicColumns, width >= 640 ? 2 : 1);
      assert.equal(geometry.panelBottomPadding, '0px');
      const copy = page.locator('[data-copy-mail]');
      await copy.click();
      const mail = await page.locator('[data-mail-link]').getAttribute('href');
      assert.equal(await page.evaluate(() => navigator.clipboard.readText()), mail.slice(7));
      if ([375, 768, 1440].includes(width)) await recordEvidence(page, `home-${width}`);
      results.push({ page: 'home', width, passed: true, ...geometry });
    }
    for (const width of [320, 1440]) {
      await page.setViewportSize({ width, height: width === 320 ? 568 : 900 });
      await page.goto(origin);
      await page.evaluate(() => document.fonts.ready);
      assert.equal(await page.locator('.hero__service a').count(), 0);
      assert.doesNotMatch(await page.locator('#hero-title').innerText(), /\.\s*$/);
      assert.ok(await page.locator('.hero__work-link').evaluateAll(links =>
        links.length === 2 && links.every(link => getComputedStyle(link).textDecorationLine === 'none')));
      const project = page.locator('#project-list .track-hushabye a');
      assert.equal(await project.getAttribute('href'), 'hushabye.html');
      const shortcut = page.locator('.hero__links a[href="#tools"]');
      await shortcut.focus();
      await page.keyboard.press('Enter');
      await page.waitForFunction(() => {
        const heading = document.getElementById('work-title').getBoundingClientRect();
        // The URL changes before the hashchange listener applies the filter.
        return location.hash === '#tools' && document.querySelector('[data-filter="tools"]').getAttribute('aria-pressed') === 'true'
          && heading.top >= document.querySelector('.site-header').getBoundingClientRect().bottom - 1
          && heading.bottom < innerHeight;
      }, null, { timeout: 5000 });
      assert.equal(await page.locator('.wcard:visible').count(), 3);
      assert.equal(await page.locator('[data-filter="tools"]').getAttribute('aria-pressed'), 'true');
      results.push({ check: 'keyboard shortcut to audio tools', width, passed: true });
      await page.goto(origin + '/#games');
      await page.reload({ waitUntil: 'load' });
      await page.waitForFunction(() => {
        const heading = document.querySelector('#work-title').getBoundingClientRect();
        return heading.top >= document.querySelector('.site-header').getBoundingClientRect().bottom - 1
          && heading.bottom < innerHeight;
      });
      assert.equal(await page.locator('[data-filter="games"]').getAttribute('aria-pressed'), 'true');
      results.push({ check: 'direct filter link keeps the heading visible', width, passed: true });
    }
    if (process.env.PORTFOLIO_BROWSER === 'chrome') {
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await page.setViewportSize({ width: 768, height: 900 });
      await page.goto(origin);
      const preview = page.locator('[data-preview-video]');
      assert.equal(await page.locator('.hero-reel button').count(), 1);
      await page.waitForFunction(() => document.querySelector('[data-preview-video]').currentTime > 0);
      assert.equal(await preview.evaluate(v => v.muted), true);
      assert.deepEqual(await preview.evaluate(v => [v.videoWidth, v.videoHeight]), [1920, 1080]);
      assert.doesNotMatch(await page.locator('[data-showreel-play]').innerText(), /showreel/i);
      await page.locator('[data-showreel-play]').click();
      assert.equal(await preview.evaluate(v => v.paused), true);
      await page.keyboard.press('Escape');
      const held = await preview.evaluate(v => v.currentTime);
      await page.waitForFunction(t => document.querySelector('[data-preview-video]').currentTime > t + 0.2, held);
      results.push({ check: 'one launch button, silent preview resumes after closing the film', width: 768, passed: true });
      await page.emulateMedia({ reducedMotion: 'reduce' });
      for (const width of [320, 1440]) {
        await page.setViewportSize({ width, height: 720 });
        await page.goto(origin);
        const launch = page.locator('[data-showreel-play]');
        const chapters = page.locator(chapterSelector);
        assert.equal(await chapters.count(), 5);
        assert.equal(await page.locator('[data-showreel-cue]:visible').count(), 0);
        for (const chapter of await chapters.all()) {
          const at = Number(await chapter.getAttribute('data-showreel-cue'));
          await launch.press('Enter');
          assert.equal(await page.locator(chapterSelector + ':visible').count(), 5);
          await chapter.focus();
          await page.keyboard.press('Enter');
          await page.waitForFunction(start => {
            const film = document.querySelector('.hero__film');
            return !film.paused && film.readyState >= 2 && film.currentTime >= start - 0.01 && film.currentTime < start + 2;
          }, at);
          const current = page.locator(chapterSelector + '[aria-current]:not([aria-current="false"])');
          assert.equal(await current.count(), 1);
          assert.equal(Number(await current.getAttribute('data-showreel-cue')), at);
          assert.equal(await chapter.evaluate(el => el === document.activeElement), true);
          await page.keyboard.press('Escape');
          assert.equal(await launch.evaluate(el => el === document.activeElement), true);
          assert.equal(await page.locator('[data-showreel-cue]:visible').count(), 0);
          assert.equal(await page.locator('.hero__film').evaluate(el => el.paused), true);
          results.push({ check: 'reel chapter playback and focus', width, at, passed: true });
        }
      }
    }
    for (const [width, height] of [[568, 320], [900, 520], [960, 540]]) {
      await page.setViewportSize({ width, height });
      await page.goto(origin + '/dark-side-approaching.html');
      await page.locator('.dsa .ft-watch').click();
      const bounds = await page.locator('#dsa-prologue video').boundingBox();
      assert.ok(bounds.y >= 0 && bounds.y + bounds.height <= height + 1, 'Prologue fits landscape');
      await page.goto(origin);
      await page.locator('[data-showreel-play]').click();
      const chapters = page.locator(chapterSelector);
      assert.equal(await chapters.count(), 5);
      for (const cue of await chapters.all()) {
        const rect = await cue.boundingBox();
        assert.ok(rect && rect.width > 0 && rect.height > 0
          && rect.x >= 0 && rect.x + rect.width <= width + 1
          && rect.y >= 0 && rect.y + rect.height <= height + 1, 'Chapter fits landscape');
      }
      results.push({ check: 'landscape player and chapters', width, passed: true });
    }
    for (const route of ['autotrim.html', '404.html']) {
      for (const width of [320, 768, 1440]) {
        await page.setViewportSize({ width, height: 1000 });
        await page.goto(`${origin}/${route}`, { waitUntil: 'load' });
        await loadImages(page);
        await assertTextFits(page, route === 'autotrim.html' ? '.ft' : '.error-page');
        if (route === 'autotrim.html') {
          assert.equal(await page.locator('#at-flow-title').count(), 1, 'The homepage links to #at-flow-title');
          assert.match(await page.locator('section:has(#at-release-title)').textContent(), /queue/i);
          await recordEvidence(page, `autotrim-${width}`);
        }
        results.push({ page: route, width, passed: true });
      }
    }
    const interactive = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    interactive.setDefaultTimeout(8000);
    await interactive.goto(origin + '/#work');
    for (const [kind, name] of [['games','Dark Side Approaching'], ['film','Frankenstahl'], ['tools','AutoTrim Exporter']]) {
      await interactive.locator('[data-filter="' + kind + '"]').click();
      assert.equal(await interactive.locator('.stage-title').textContent(), name);
      await interactive.locator('.work-browser').evaluate(el => Promise.all(el.getAnimations().map(anim => anim.finished)));
      await interactive.reload();
      assert.equal(await interactive.locator('[aria-pressed="true"][data-filter]').getAttribute('data-filter'), kind);
      results.push({ check: 'shareable filter', kind, passed: true });
    }
    await interactive.locator('[data-filter="work"]').click();
    const row = interactive.locator('.track-hushabye a');
    await row.hover();
    await interactive.waitForFunction(() => document.querySelector('.stage-title').textContent === 'HUSHABYE');
    if (process.env.PORTFOLIO_BROWSER === 'chrome') {
      await interactive.waitForFunction(() => document.querySelector('.work-stage video')?.currentTime > 0);
      assert.equal(await interactive.locator('.work-stage video').evaluate(el => el.muted), true);
    }
    await interactive.emulateMedia({ reducedMotion: 'reduce' });
    await interactive.waitForFunction(() => document.querySelector('.work-stage video')?.paused);
    await interactive.close();
    results.push({ check: 'hover and live motion preference', passed: true });
    const touch = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    await touch.goto(origin + '/#all');
    assert.equal(await touch.locator('.wcard:visible').count(), 19);
    await touch.locator('[data-filter=work]').tap();
    assert.equal(await touch.locator('.wcard:visible').count(), 6);
    await touch.locator('.work-more').tap();
    assert.equal(await touch.locator('.wcard:visible').count(), 19);
    await touch.locator('[data-filter="games"]').tap();
    await touch.locator('.wcard:visible a').first().tap();
    await touch.waitForURL('**/dark-side-approaching.html', { timeout: 8000 });
    await touch.close();
    results.push({ check: 'touch filter and single tap to project', passed: true });
    const noJS = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 375, height: 1000 } });
    const fallback = await noJS.newPage();
    await fallback.goto(origin);
    assert.equal(await fallback.locator('.hero-reel').isVisible(), false);
    assert.equal(await fallback.locator('.hero__film[controls]').isVisible(), true);
    assert.equal(await fallback.locator('[data-showreel-cue]:visible').count(), 0);
    assert.equal(await fallback.locator('.wcard a:visible').count(), 19);
    assert.equal(await fallback.locator('.work-filters').isVisible(), false);
    assert.equal(await fallback.locator('.music-cta__link').isVisible(), true);
    assert.equal(await fallback.locator('[data-mail-link]').isVisible(), true);
    assert.equal(await fallback.locator('[data-copy-mail]').isVisible(), false);
    await fallback.locator('a[href="#tools"]').click();
    assert.equal(await fallback.locator('#tools a').getAttribute('href'), 'autotrim.html');
    results.push({ check: 'no-JavaScript navigation and archive', passed: true });
    assert.deepEqual(errors, [], 'Browser scripts emitted runtime errors');
    results.push({ check: 'runtime errors', passed: true });
  } finally {
    if (browser) await browser.close();
    server.kill();
    log.end();
    fs.writeFileSync(path.join(output, 'report.json'), JSON.stringify(results, null, 2));
  }
}

main().then(() => console.log(JSON.stringify(results, null, 2))).catch((error) => {
  fs.writeFileSync(path.join(output, 'failure.txt'), error.stack || String(error));
  console.error(error);
  process.exitCode = 1;
});
