'use strict';

// Optional Playwright regression test after npm run build. A pressed button
// alone is not evidence that the audience hears the right audio.
const assert = require('node:assert/strict');
const path = require('node:path');
const { once } = require('node:events');
const { chromium } = require('playwright');
const { createPreviewServer } = require('./serve-dist.cjs');

async function check(page) {
  // Tap the last node feeding the speakers, leaving playback unmodified.
  await page.addInitScript(() => {
    const connect = AudioNode.prototype.connect;
    AudioNode.prototype.connect = function (node, ...args) {
      if (node === this.context.destination) {
        window.meter = this.context.createAnalyser();
        window.meter.fftSize = 4096;
        connect.call(this, window.meter);
      }
      return connect.call(this, node, ...args);
    };
  });
  await page.goto('/frankenstahl.html');
  const select = name => page.locator('[data-track="' + name + '"]').click();
  async function measure(time) {
    await page.locator('.ft-hero__film').evaluate((v, t) => { v.currentTime = t; }, time);
    await page.waitForFunction(t => {
      const v = document.querySelector('.ft-hero__film');
      return window.meter && !v.seeking && !v.paused && v.currentTime > t + 0.35;
    }, time, { timeout: 5000 });
    return page.evaluate(() => {
      const v = document.querySelector('.ft-hero__film');
      if (!v.muted || v.webkitAudioDecodedByteCount > 0) throw new Error('Film has its own audio');
      const samples = new Float32Array(window.meter.fftSize);
      window.meter.getFloatTimeDomainData(samples);
      return 10 * Math.log10(samples.reduce((sum, x) => sum + x * x, 0) / samples.length);
    });
  }

  await page.locator('.mix-example').click();
  await page.waitForSelector('.reaper-strip');
  assert.equal(await page.locator('[data-picture=session]').getAttribute('aria-pressed'), 'true');
  await page.locator('.reaper-nav select').selectOption({ index: 8 });
  await page.waitForFunction(() => document.querySelector('.reaper-title').textContent === 'Behind the robot');
  const source = await page.locator('.ft-hero__film').evaluate(v => v.currentSrc);
  for (const picture of ['film', 'session']) {
    await page.locator('[data-picture="' + picture + '"]').click();
    assert.equal(await page.locator('.reaper-strip').isVisible(), picture === 'session');
    assert.equal(await page.locator('.ft-hero__film').evaluate(v => v.currentSrc), source);
    // The title has music but no effects. Also check a loud engine hit so
    // an accidentally silent player cannot pass as a working effects stem.
    assert(await measure(22.7) > -50, picture + ' missing engine');
    assert(await measure(56) < -95, picture + ' score leaked into effects');
    await select('music');
    assert(await measure(56) > -65, picture + ' missing score');
    assert(await measure(0.1) < -70, picture + ' stapler leaked into music');
    await select('mix');
    assert(await measure(0.1) > -65, picture + ' missing stapler');
    assert(await measure(56) > -65, picture + ' missing music in full mix');
    await select('fx');
    assert(await measure(56) < -95, picture + ' mix continued after switching');
    console.log(picture + ' audio passed');
  }
}

async function main() {
  const server = createPreviewServer(path.resolve(__dirname, '../dist'));
  let browser;
  try {
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL, args: ['--mute-audio'] });
    await check(await browser.newPage({ baseURL: 'http://127.0.0.1:' + server.address().port }));
  } finally {
    if (browser) await browser.close();
    server.close();
  }
}

if (require.main === module) main().catch(error => { console.error(error); process.exitCode = 1; });
