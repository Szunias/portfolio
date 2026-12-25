#!/usr/bin/env node
/* Draws the 1200x630 pictures that chats and social sites show for a link:
 * the page's field colour, its cut letters and its cut-out.
 *   node scripts/make-og.cjs            every page
 *   node scripts/make-og.cjs ray music  only these
 * The card of the home page is the page itself, so build the site first.
 * Needs Playwright with Chromium. Results go to src/assets/og/. */
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');
const { loadLetters, snipHtml } = require('./build/lettering.cjs');
const { loadProjects } = require('./build/project-index.cjs');
const { createPreviewServer } = require('./serve-dist.cjs');
const { pages } = require('../site.config.cjs');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'src/assets/og');
const css = ['_tokens', '_chrome'].map(name => fs.readFileSync(path.join(ROOT, `src/css/${name}.css`), 'utf8')).join('\n');

// Pages that are not projects. Extra figures stand in a row, back to front.
const OTHER = {
  projects: { title: 'Projects', field: 'yellow', figures: ['one-means-wait', 'ray', 'nottoday'] },
  about: { title: 'I’m Igor', field: 'green', figures: ['igor'] },
  music: { title: 'Music', field: 'pink', figures: ['music'] },
  contact: { title: 'Hello', field: 'yellow', figures: ['contact'] },
  404: { title: 'Nothing/here', field: 'red', figures: ['ray'] },
};

function titleOf(slug, fallback) {
  const source = fs.readFileSync(path.join(ROOT, `src/pages/${slug}.html`), 'utf8');
  return /<h1[^>]*>\{\{title:([^{}]+)\}\}/.exec(source)?.[1] || fallback;
}

function card(slug, projects, letters) {
  const project = projects.find(entry => entry.slug === slug);
  const { title, field, figures } = OTHER[slug] || { title: titleOf(slug, project?.name || slug), field: project?.field || 'ink', figures: [slug] };
  const images = figures.map(name => `<img src="${pathToFileURL(path.join(ROOT, `src/assets/cut/${name}.webp`))}" alt="">`).join('');
  return `<!doctype html><meta charset="utf-8"><style>${css}
    body { margin: 0; width: 1200px; height: 630px; overflow: hidden; position: relative; background: var(--field); color: var(--on); }
    .snips { position: absolute; left: 52px; top: 50%; translate: 0 -50%; --h: min(calc(560px / var(--w)), calc(520px / var(--n)), 230px); }
    .cast { position: absolute; right: 0; bottom: 0; width: 570px; height: 610px; display: flex; justify-content: flex-end; align-items: flex-end; z-index: -1; }
    body { isolation: isolate; }
    .cast img { max-width: 100%; max-height: 100%; min-width: 0; object-fit: contain; object-position: bottom right; }
    .cast img + img { margin-left: -90px; }
  </style><body class="field--${field}"><div class="cast">${images}</div>${snipHtml(title, letters)}`;
}

/** The home page without its menu and button. */
async function home(sheet) {
  const server = createPreviewServer(path.join(ROOT, 'dist')).listen(0, '127.0.0.1');
  await new Promise(resolve => { server.once('listening', resolve); });
  await sheet.goto(`http://127.0.0.1:${server.address().port}/`);
  await sheet.addStyleTag({ content: '.bar, .me .play, .skip-link { display: none !important; } .me { top: 9cqh !important; } .me h1 { --h: min(17cqh, 8cqw) !important; } .me .snips__line + .snips__line { --h: min(13cqh, 6.4cqw) !important; } .me p { font-size: 1.9rem !important; }' });
  // The card stays online for years, so it leaves out that he is looking for work now.
  await sheet.locator('.me p').evaluate(line => { line.textContent = 'I make sound and music for games and animated films.'; });
  await sheet.screenshot({ path: path.join(OUT, 'index.jpg'), type: 'jpeg', quality: 84 });
  server.close();
}

async function main() {
  const wanted = process.argv.slice(2);
  const projects = loadProjects();
  const letters = loadLetters();
  const temporary = path.join(OUT, '.card.html');
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch(process.env.PORTFOLIO_BROWSER ? { executablePath: process.env.PORTFOLIO_BROWSER } : {});
  try {
    const sheet = await browser.newPage({ viewport: { width: 1200, height: 630 } });
    for (const { slug } of pages) {
      if (wanted.length && !wanted.includes(slug)) continue;
      if (slug === 'index') { await home(sheet); continue; }
      fs.writeFileSync(temporary, card(slug, projects, letters));
      await sheet.goto(pathToFileURL(temporary).href);
      await sheet.screenshot({ path: path.join(OUT, `${slug}.jpg`), type: 'jpeg', quality: 82 });
    }
  } finally {
    fs.rmSync(temporary, { force: true });
    await browser.close();
  }
}

main().catch(error => { console.error(error); process.exit(1); });
