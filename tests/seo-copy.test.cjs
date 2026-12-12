const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const config = require('../site.config.cjs');
const { schemaTags, structuredDataIssues } = require('../scripts/build/seo.cjs');

const readPage = slug => fs.readFileSync(path.join(__dirname, '../src/pages', `${slug}.html`), 'utf8');

test('public pages have distinct titles and descriptions', () => {
  const pages = config.pages.filter(page => !page.noindex && page.sitemap !== false);
  for (const field of ['title', 'description']) {
    const seen = new Set();
    for (const page of pages) {
      assert.ok(page[field].trim(), `${page.slug}: empty ${field}`);
      assert.equal(seen.has(page[field]), false, `${page.slug}: duplicate ${field}`);
      seen.add(page[field]);
    }
  }
});

test('homepage and contact describe freelance work in visible copy as well as metadata', () => {
  for (const slug of ['index', 'contact']) {
    const page = config.pages.find(entry => entry.slug === slug);
    const html = readPage(slug);
    assert.match(page.description, /freelance/i);
    assert.match(html, /<p(?:\s[^>]*)?>[^<]*freelance[^<]*<\/p>/i);
    assert.ok(html.includes('mailto:igorszuniewiczwork@gmail.com'));
    const schema = schemaTags(page, new URL(page.canonical).origin);
    assert.deepEqual(structuredDataIssues(schema, page, new URL(page.canonical).origin), []);
    const graph = JSON.parse(schema.match(/<script[^>]*>([\s\S]*?)<\/script>/)[1])['@graph'];
    assert.equal(graph.find(node => node['@id'] === `${page.canonical}#webpage`).description, page.description);
  }
});

test('contact requests enough context without claiming a fixed response time or immediate availability', () => {
  const html = readPage('contact');
  assert.match(html, /which engine you’re using/i);
  assert.match(html, /what you need help with/i);
  assert.match(html, /when it’s due/i);
  assert.match(html, /job description and location/i);
  assert.match(html, /English or Polish/);
  assert.doesNotMatch(html, /reply within|response within|available immediately|guaranteed/i);
});

const { stripTags } = require('../scripts/build/html-utils.cjs');

// Check authored prose only. Underscores belong in code, track names and file paths.
for (const { slug, description } of config.pages.filter(page => !page.noindex && page.sitemap !== false)) {
  test(slug + ' has specific headings and no decorative prose delimiters', () => {
    const source = readPage(slug).replace(/<(code|pre|script|svg)\b[^>]*>[\s\S]*?<\/\1>/gi, '');
    const headings = [...source.matchAll(/<h[123]\b[^>]*>([\s\S]*?)<\/h[123]>/gi)];
    for (const [, heading] of headings) {
      assert.doesNotMatch(stripTags(heading), /^(?:Overview|Challenges|Solution|Features|What I learned|The core system|The short version)$/i);
    }
    const prose = [...source.matchAll(/<(p|figcaption|h[123])\b[^>]*>([\s\S]*?)<\/\1>/gi)].map(match => stripTags(match[2]));
    for (const text of [...prose, description]) {
      assert.doesNotMatch(text, /(?:^|\s)(?:\/{2,}|\\?_+)(?:\s|$)/);
      assert.doesNotMatch(text, /\b(?:delve into|game.changing|cutting.edge|seamlessly blends?|push(?:es|ing) the boundaries|in the realm of)\b/i);
    }
  });
}

test('Frankenstahl pairs each session image with one direct audio cue', () => {
  const page = readPage('frankenstahl');
  const shots = [...page.matchAll(/<figure class="steel-take"[^>]*>([\s\S]*?)<\/figure>/g)];
  const markers = shots.map(([, body]) => {
    assert.doesNotMatch(body, /<h[1-6]\b/);
    assert.match(body, /data-image-zoom/);
    const cue = body.match(/<figcaption>[\s\S]*?#t=(\d+)"[^>]*data-t="\1" data-listen="(fx|music)"/);
    assert.ok(cue, 'The media fragment must also work without scripts');
    return [cue[2], Number(cue[1])];
  });
  assert.deepEqual(markers, [['fx', 8], ['fx', 20], ['fx', 34], ['music', 35]]);
});
