/* What every page must say and must not say. The rules are in HUMANIZE-GUIDE.md. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const config = require('../site.config.cjs');
const { loadProjects } = require('../scripts/build/project-index.cjs');
const { stripTags, attrValue } = require('../scripts/build/html-utils.cjs');

const readPage = slug => fs.readFileSync(path.join(__dirname, '../src/pages', `${slug}.html`), 'utf8');
const listed = new Map(loadProjects().map(project => [project.slug, project]));
const published = config.pages.filter(page => !page.noindex);

for (const { slug, description } of config.pages) {
  test(`${slug} reads like a person wrote it`, () => {
    const source = readPage(slug);
    const headings = [...source.matchAll(/<h[1-6]\b[^>]*>([\s\S]*?)<\/h[1-6]>/gi)].map(match => stripTags(match[1]));
    for (const heading of headings) {
      assert.ok(heading, 'empty heading');
      assert.doesNotMatch(heading, /^(?:Overview|Challenges?|Solution|Features|Role|Key takeaways|What I learned|The core system|The short version)$/i);
    }
    const text = stripTags(source);
    for (const words of [text, description]) {
      assert.doesNotMatch(words, /\b(?:delve|game.chang\w+|cutting.edge|seamless\w*|push(?:es|ing) the boundaries|in the realm of|immersive experience|passionate about|elevate[sd]?)\b/i);
      assert.doesNotMatch(words, /(?:^|\s)(?:\/{2,}|\\?_+)(?:\s|$)/, 'stray markup');
      assert.doesNotMatch(words, /[—·|•]/, 'no dashes, dots or bars as decoration');
    }
    // A figure or a picture says what it shows, or states alt="" when the text already does.
    for (const [image] of source.matchAll(/<img\b[^>]*>/gi)) {
      assert.match(image, /\balt="/, image);
      assert.doesNotMatch(attrValue(image, 'alt'), /: x$|\btodo\b/i, 'unfinished picture description');
    }
    for (const [, caption] of source.matchAll(/<figcaption\b[^>]*>([\s\S]*?)<\/figcaption>/gi)) assert.ok(stripTags(caption), 'empty caption');
  });
}

for (const page of config.pages.filter(entry => entry.layout === 'project')) {
  const project = listed.get(page.slug);
  test(`${page.slug} is a short project page with something to press`, () => {
    const source = readPage(page.slug);
    assert.match(source, /^<header class="hero[^"]* field--\{\{FIELD\}\}"/);
    const title = source.match(/<h1>\{\{title:([^{}]+)\}\}<\/h1>/)?.[1].replaceAll('~', '').replace(/\s*\/\s*/g, ' ');
    if (project) assert.equal(stripTags(title), project.name);
    assert.match(source, /<img class="figure" src="assets\/cut\/[\w-]+\.webp" alt="[^"]+"/);
    const lead = stripTags(source.match(/<p class="hero__lead">([\s\S]*?)<\/p>/)?.[1] || '');
    assert.match(lead, /\b(?:I|my|we)\b/i, 'the first lines say what Igor did');
    assert.match(source, /<a class="play\b/, 'the first screen has a button');

    // Sound and music can be heard. Only a tool may offer a download instead.
    const plays = /\bdata-(?:film|tape)="/.test(source);
    const audible = !project || project.did.includes('sound') || project.did.includes('music');
    assert.ok(plays || (!audible && /<a class="play play--go"/.test(source)), 'nothing to watch or hear');

    const story = [...source.matchAll(/<p\b(?! class="(?:links|hero__go))[^>]*>([\s\S]*?)<\/p>/g)].map(match => stripTags(match[1])).join(' ');
    const words = story.split(/\s+/).filter(Boolean).length;
    assert.ok(words >= 40 && words <= 150, `${words} words`);
  });
}

test('other people’s work is credited to them', () => {
  for (const [slug, names] of Object.entries({
    frankenstahl: ['Jonas Kemna', 'Fatime Asadi', 'Léa Fauquant'],
    akantilado: ['Noah Bots'],
    ray: ['Tijn Valcke', 'Charlie Vervaecke', 'Lenny Mark Irons'],
    amorak: ['Arnold De Rauw', 'Maarten Leys'],
    ifmc: ['Lorenzo Fresta', 'Cameron Perry'],
  })) {
    const text = stripTags(readPage(slug));
    for (const name of names) assert.ok(text.includes(name), `${slug} does not name ${name}`);
  }
  for (const page of config.pages.filter(entry => entry.schemaRole === 'contributor')) {
    assert.match(readPage(page.slug), /<dl class="credits">/, `${page.slug} is team work and needs credits`);
  }
});

test('versions of other people’s films and games are called versions', () => {
  assert.match(stripTags(readPage('amorak')), /my own version/i);
  assert.match(stripTags(readPage('ifmc')), /contest/i);
  assert.match(stripTags(readPage('sounddesign')), /\b(?:practice|my own|redesign|rebuilt|replaced|exercise)/i);
});

test('public pages have distinct titles and descriptions', () => {
  for (const field of ['title', 'description', 'ogImage']) {
    const values = published.map(page => page[field]);
    assert.deepEqual(values.filter((value, index) => values.indexOf(value) !== index), [], field);
  }
});

test('contact says what Igor is open to and in which language, without promising a reply time', () => {
  const text = stripTags(readPage('contact'));
  assert.match(text, /freelance/i);
  assert.match(text, /English or Polish/);
  assert.doesNotMatch(text, /reply within|response within|available immediately|guaranteed/i);
  assert.ok(readPage('contact').includes('href="mailto:igorszuniewiczwork@gmail.com"'));
});

test('decoration the design rejected does not come back', () => {
  const css = fs.readdirSync(path.join(__dirname, '../src/css')).filter(file => file.endsWith('.css'))
    .map(file => fs.readFileSync(path.join(__dirname, '../src/css', file), 'utf8')).join('\n');
  assert.doesNotMatch(css, /monospace|text-transform:\s*uppercase|eyebrow|wave(?:form|line)|stats-grid/i);
  assert.doesNotMatch(published.map(page => readPage(page.slug)).join('\n'), /class="[^"]*\b(?:eyebrow|tag|pill|stats?|waveform)\b/i);
});
