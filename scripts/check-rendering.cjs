'use strict';

// Optional Playwright check of an existing dist/. Use the same external NODE_PATH
// as check-home-layout.cjs, with Chrome and Playwright's Firefox and WebKit installed.
//   node scripts/check-rendering.cjs
//   RENDER_PAGES=index,music RENDER_SIZES=320x568,844x390 RENDER_BROWSERS=webkit node scripts/check-rendering.cjs
// RENDER_WORKERS limits concurrent pages per browser. RENDER_OUTPUT selects the report directory.

const fs = require('node:fs');
const path = require('node:path');
const { once } = require('node:events');
const { pages } = require('../site.config.cjs');
const { createPreviewServer } = require('./serve-dist.cjs');

const root = path.resolve(__dirname, '..');
const sizes = ['320x568', '390x844', '844x390', '768x1024', '1024x768', '1366x768', '1440x900', '1920x1080'];
const browsers = ['chrome', 'firefox', 'webkit'];

function selection(key, defaults, valid = value => defaults.includes(value)) {
  if (process.env[key] === undefined) return defaults;
  const values = new Set(process.env[key].split(',').map(value => value.trim()));
  for (const value of values) {
    if (!valid(value)) throw new Error(`Invalid ${key} value: ${JSON.stringify(value)}`);
  }
  return [...values];
}

// Run inside the browser. A heading's border box may fit even if a single
// unbreakable word, inline graphic or transformed line escapes it.
function inspectLayout() {
  const { clientWidth, scrollWidth } = document.documentElement;
  const issues = [];
  if (scrollWidth > clientWidth + 1) issues.push(`Document width ${scrollWidth}px exceeds ${clientWidth}px`);
  for (const img of document.images) {
    if (!img.naturalWidth || !img.naturalHeight) issues.push('Broken image: ' + (img.currentSrc || img.src || img.outerHTML.slice(0, 100)));
  }
  const visible = el => !el.closest('.sr-only, .reel-visually-hidden') &&
    el.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  const range = document.createRange();
  for (const heading of document.querySelectorAll('h1,h2')) {
    if (!visible(heading)) continue;
    const rects = [...heading.querySelectorAll('img,svg')].filter(visible).map(el => el.getBoundingClientRect());
    const walker = document.createTreeWalker(heading, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      if (!node.textContent.trim() || !visible(node.parentElement)) continue;
      range.selectNodeContents(node);
      rects.push(...range.getClientRects());
    }
    const spill = rects.find(r => r.width && (r.left < -1 || r.right > clientWidth + 1));
    if (spill) {
      const label = heading.id || heading.textContent.trim().replace(/\s+/g, ' ').slice(0, 100);
      issues.push(`${heading.tagName} "${label}" spans ${Math.floor(spill.left)}..${Math.ceil(spill.right)}px in ${clientWidth}px`);
    }
  }
  return { clientWidth, scrollWidth, images: document.images.length, issues };
}

async function check(browser, origin, output, { engine, slug, size }) {
  const [width, height] = size.split('x').map(Number);
  const errors = new Set();
  const result = { engine, slug, size };
  let page;
  try {
    page = await browser.newPage({ viewport: { width, height }, reducedMotion: 'reduce' });
    page.setDefaultTimeout(15000);
    page.on('pageerror', error => errors.add('JS: ' + error.message));
    page.on('response', response => {
      if (response.status() >= 400 && response.url().startsWith(origin + '/')) {
        errors.add(`HTTP ${response.status()} ${response.url().slice(origin.length)}`);
      }
    });
    page.on('requestfailed', request => {
      if (request.url().startsWith(origin + '/') && ['script', 'stylesheet', 'font'].includes(request.resourceType())) {
        errors.add(`${request.failure()?.errorText} ${request.url().slice(origin.length)}`);
      }
    });
    // Do not fetch third-party resources during local layout checks.
    await page.route(url => /^https?:$/.test(url.protocol) && url.origin !== origin, route => route.abort());
    const response = await page.goto(origin + (slug === 'index' ? '/' : '/' + slug + '.html'));
    if (!response?.ok()) throw new Error('Failed to load registered page');
    await page.evaluate(() => {
      for (const image of document.images) image.loading = 'eager';
    });
    await page.waitForFunction(() => Array.from(document.images).every(image => image.complete));
    await page.evaluate(async () => {
      await document.fonts.ready;
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    });
    const { issues, ...geometry } = await page.evaluate(inspectLayout);
    Object.assign(result, geometry);
    issues.forEach(issue => errors.add(issue));
  } catch (error) {
    errors.add(error.message);
  } finally {
    if (page && errors.size) {
      const name = `${engine}-${slug}-${size}.png`;
      try {
        await page.screenshot({ path: path.join(output, name), fullPage: true, animations: 'disabled' });
        result.screenshot = name;
      } catch (error) {
        errors.add('Screenshot: ' + error.message);
      }
    }
    if (page) await page.close().catch(error => errors.add(error.message));
  }
  if (errors.size) console.error(`${engine} ${slug} ${size}: ${[...errors].join('; ')}`);
  return { ...result, passed: !errors.size, errors: [...errors] };
}

async function main() {
  const engines = selection('RENDER_BROWSERS', browsers);
  const slugs = selection('RENDER_PAGES', pages.map(page => page.slug));
  const screens = selection('RENDER_SIZES', sizes, size => /^[1-9]\d{1,3}x[1-9]\d{1,3}$/.test(size));
  const workers = Number(process.env.RENDER_WORKERS ?? 4);
  if (!Number.isInteger(workers) || workers < 1 || workers > 16) throw new Error('RENDER_WORKERS must be 1..16');
  const output = path.resolve(root, process.env.RENDER_OUTPUT || 'layout-results/rendering');
  const dist = path.join(root, 'dist');
  if (!fs.existsSync(path.join(dist, 'index.html'))) throw new Error('Build dist/ before running this check');
  const playwright = require('playwright');
  const tests = slugs.flatMap(slug => screens.map(size => ({ slug, size })));
  const report = { expected: tests.length * engines.length, launchErrors: [], results: [] };
  fs.mkdirSync(output, { recursive: true });
  const server = createPreviewServer(dist).listen(0, '127.0.0.1');
  await once(server, 'listening');
  try {
    const origin = 'http://127.0.0.1:' + server.address().port;
    for (const engine of engines) {
      let browser;
      try {
        browser = engine === 'chrome'
          ? await playwright.chromium.launch({ channel: process.env.PORTFOLIO_BROWSER || 'chrome', args: ['--mute-audio'] })
          : await playwright[engine].launch();
      } catch (error) {
        report.launchErrors.push({ engine, error: error.message });
        console.error(engine, error.message);
        continue;
      }
      try {
        console.log(`${engine} ${browser.version()} — ${tests.length} checks`);
        let next = 0;
        const results = [];
        async function worker() {
          while (next < tests.length) {
            const index = next++;
            results[index] = await check(browser, origin, output, { engine, ...tests[index] });
          }
        }
        await Promise.all(Array.from({ length: workers }, worker));
        report.results.push(...results);
        console.log(`${engine}: ${results.filter(r => r.passed).length}/${tests.length} passed`);
      } finally {
        await browser.close();
      }
    }
  } finally {
    server.close();
    const passed = report.results.filter(result => result.passed).length;
    const file = path.join(output, 'report.json');
    fs.writeFileSync(file, JSON.stringify({ passed, ...report }, null, 2) + '\n');
    console.log(`${passed}/${report.expected} passed. Report: ${file}`);
    if (passed !== report.expected) process.exitCode = 1;
  }
}

if (require.main === module) main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
