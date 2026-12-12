const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const config = require('../site.config.cjs');
const { buildFixture } = require('./helpers/build-fixture.cjs');
const { attrValue, decodeHtmlAttr, stripTags } = require('../scripts/build/html-utils.cjs');

const root = path.resolve(__dirname, '..');
const home = 'https://igorszuniewicz.com/';
const origin = new URL(home).origin;
// Keep this independent of the registry. Flipping noindex and sitemap together
// must not silently retire a project or publish an alternative layout.
const published = [
  'index', 'music', 'contact', 'frankenstahl', 'hushabye', 'dark-side-approaching',
  'sidar', 'shadowframes', 'nottoday', 'ray', 'akantilado', 'transientica',
  'ai-audio-research', 'autotrim', 'audioq', 'amorak', 'pausedeserve', 'richter',
  'ifmc', 'sounddesign', 'wwiseprojects', 'mowik', 'xrlabs',
];
const urlFor = slug => slug === 'index' ? home : home + slug + '.html';
const publicUrls = published.map(urlFor);

// Use the staged builder with the real markup, catalog and support files.
// Only filenames matter for media discovery. Do not copy production recordings.
function buildSite(t) {
  const { root: temp, config: fixture, build, write } = buildFixture(t);
  fs.rmSync(path.join(temp, 'src/pages'), { recursive: true });
  for (const dir of ['src/pages', 'src/css', 'src/js', 'src/layouts', 'src/partials', 'src/data', 'src/static']) {
    fs.cpSync(path.join(root, dir), path.join(temp, dir), { recursive: true });
  }
  for (const dir of ['src/assets', 'old/public/assets', 'old/public/wwiseprojectsinfo', 'showreel/output']) {
    for (const file of fs.readdirSync(path.join(root, dir), { recursive: true, withFileTypes: true })) {
      if (file.isFile()) write(path.relative(root, path.join(file.parentPath, file.name)), '');
    }
  }
  for (const file of fs.readdirSync(root)) {
    if (/\.(png|webp|jpg)$/i.test(file)) write(file, '');
  }
  Object.assign(fixture, config);
  build.main();
  return file => fs.readFileSync(path.join(temp, 'dist', file), 'utf8');
}

const attr = (tag, name) => decodeHtmlAttr(attrValue(tag, name));
const normalize = text => text.normalize('NFC').trim().replace(/\s+/g, ' ').toLowerCase();

function documentHead(page, html) {
  html = html.replace(/<!--[\s\S]*?-->/g, '');
  const head = html.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i)?.[1];
  assert.ok(head, page.slug + ': missing document head');
  const tags = head.match(/<meta\b[^>]*>/gi) || [];
  const values = name => tags.filter(tag => (attr(tag, 'property') || attr(tag, 'name')).toLowerCase() === name)
    .map(tag => attr(tag, 'content'));
  function meta(name) {
    const matches = values(name);
    assert.equal(matches.length, 1, page.slug + ': expected one ' + name);
    assert.ok(matches[0].trim(), page.slug + ': empty ' + name);
    return matches[0];
  }
  const graph = [...head.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)]
    .flatMap(match => JSON.parse(match[1])['@graph']);
  const nodes = new Map(graph.map(node => [node['@id'], node]));
  return { page, html, head, meta, values, nodes };
}

test('published portfolio search metadata', async t => {
  const read = buildSite(t);
  const documents = config.pages.map(page => documentHead(page, read(page.slug + '.html')));
  const live = documents.filter(({ page }) => published.includes(page.slug));

  await t.test('canonical pages match the public inventory, sitemap and crawl directives', () => {
    const sitemap = [...read('sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g)].map(m => decodeHtmlAttr(m[1]));
    assert.deepEqual(sitemap.sort(), [...publicUrls].sort(), 'missing, repeated or unexpected sitemap locations');
    const robots = read('robots.txt');
    // The builder emits literal paths in one wildcard user-agent group.
    for (const [, blocked] of robots.matchAll(/^Disallow:[ \t]*(\/\S*)/gim)) {
      for (const url of publicUrls) {
        assert.ok(!new URL(url).pathname.startsWith(blocked), url + ': blocked by ' + blocked);
      }
    }
    for (const { page, head, meta, values, nodes } of documents) {
      const expected = urlFor(page.slug);
      const canonical = (head.match(/<link\b[^>]*>/gi) || [])
        .filter(tag => attr(tag, 'rel').toLowerCase().split(/\s+/).includes('canonical'))
        .map(tag => attr(tag, 'href'));
      assert.deepEqual(canonical, [expected], page.slug);
      assert.equal(meta('og:url'), expected, page.slug);
      const directives = [meta('robots'), ...values('googlebot')].join(', ');
      if (published.includes(page.slug)) {
        assert.doesNotMatch(directives, /\b(noindex|none|nofollow)\b/i, expected);
        assert.doesNotMatch(head, /http-equiv=["']refresh["']/i, expected);
      } else {
        assert.match(meta('robots'), /\bnoindex\b/i, expected);
        assert.equal(nodes.size, 0, expected);
      }
    }
    assert.match(read('trip/index.html'), /<meta\b[^>]*name="robots"[^>]*content="noindex\b/i);
  });

  await t.test('public documents have distinct rendered titles, descriptions and named headings', () => {
    const seen = new Map();
    for (const { page, head, html, meta } of live) {
      const title = stripTags(head.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1] || '');
      const description = meta('description');
      const heading = stripTags((html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1] || '')
        .replace(/<img\b[^>]*>/gi, tag => attr(tag, 'alt')));
      assert.equal(title, page.title, page.slug);
      assert.equal(description, page.description, page.slug);
      for (const [field, text] of Object.entries({ title, description, heading })) {
        const key = field + ':' + normalize(text);
        assert.ok(text.trim(), page.slug + ': empty ' + field);
        assert.ok(!seen.has(key), page.slug + ': duplicate ' + field + ' from ' + seen.get(key));
        seen.set(key, page.slug);
      }
    }
  });

  await t.test('every public canonical is reachable from home through static links', () => {
    const reachable = new Set([home]);
    const pages = new Map(live.map(doc => [urlFor(doc.page.slug), doc.html]));
    for (const url of reachable) {
      const html = pages.get(url).replace(/<(script|template)\b[^>]*>[\s\S]*?<\/\1>/gi, '');
      for (const tag of html.match(/<a\b[^>]*>/gi) || []) {
        if (/\bnofollow\b/i.test(attr(tag, 'rel'))) continue;
        const target = new URL(attr(tag, 'href'), url);
        if (target.origin !== origin || !target.pathname.endsWith('.html')) continue;
        const destination = origin + target.pathname;
        assert.ok(pages.has(destination), url + ': link to noncanonical page ' + target.href);
        reachable.add(destination);
      }
    }
    assert.deepEqual(reachable, new Set(publicUrls));
  });

  await t.test('Open Graph, Twitter and JSON-LD agree on the public page and its preview', () => {
    for (const { page, meta, nodes } of live) {
      const url = urlFor(page.slug);
      const web = nodes.get(url + '#webpage');
      assert.ok(web, url);
      assert.equal(web.url, url, url);
      assert.equal(web.name, page.ogTitle || page.title, url);
      assert.equal(web.description, meta('description'), url);
      assert.equal(web.image, page.ogImage, url);
      assert.equal(new URL(web.image).origin, origin, url);
      for (const [field, value] of Object.entries({
        title: web.name, description: web.description, image: web.image, 'image:alt': page.ogImageAlt,
      })) {
        assert.equal(meta('og:' + field), value, url);
        assert.equal(meta('twitter:' + field), value, url);
      }
      assert.equal(meta('og:type'), page.ogType || 'website', url);
      for (const [key, value] of Object.entries({ width: page.ogImageWidth, height: page.ogImageHeight })) {
        if (value == null) continue;
        assert.ok(Number.isInteger(value) && value > 0, url + ': invalid image ' + key);
        assert.equal(meta('og:image:' + key), String(value), url);
      }
      if (page.ogImageType) {
        const extension = path.extname(new URL(web.image).pathname).slice(1).toLowerCase();
        assert.equal(meta('og:image:type'), page.ogImageType, url);
        assert.equal(page.ogImageType, 'image/' + (extension === 'jpg' ? 'jpeg' : extension), url);
      }
    }
  });

  await t.test('JSON-LD references resolve and breadcrumb positions lead to each canonical', () => {
    for (const { page, nodes } of live) {
      const url = urlFor(page.slug);
      const web = nodes.get(url + '#webpage');
      for (const node of nodes.values()) {
        for (const reference of Object.values(node)) {
          if (reference?.['@id']) {
            assert.ok(nodes.has(reference['@id']), url + ': missing graph target ' + reference['@id']);
          }
        }
      }
      assert.equal(nodes.get(home + '#website')?.publisher?.['@id'], home + '#igor', url);
      if (url === home) continue;
      const crumbs = nodes.get(web.breadcrumb['@id']).itemListElement;
      assert.deepEqual(crumbs.map(item => [item.position, item.item]), [[1, home], [2, url]], url);
      for (const item of crumbs) assert.ok(item.name.trim(), url + ': empty breadcrumb');
      if (page.schemaType) {
        const work = nodes.get(web.mainEntity['@id']);
        assert.equal(work.url, url, url);
        assert.equal(work.description, web.description, url);
        assert.equal(work.image, web.image, url);
      }
    }
  });
});
