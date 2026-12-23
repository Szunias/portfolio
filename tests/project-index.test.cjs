const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { loadProjects, validateProjects, quiltHtml, nextHtml } = require('../scripts/build/project-index.cjs');
const { loadLetters } = require('../scripts/build/lettering.cjs');
const { attrValue, stripTags } = require('../scripts/build/html-utils.cjs');
const config = require('../site.config.cjs');

const projects = loadProjects();
const letters = loadLetters();
const assets = path.join(__dirname, '../src/assets');
const pages = ['one', 'two'].map(slug => ({ slug, layout: 'project' }))
  .concat({ slug: 'hidden', layout: 'project', noindex: true }, { slug: 'about', layout: 'page' });
const entry = (slug, extra = {}) => ({ slug, name: slug, field: 'red', kind: 'Game', did: ['sound'], ...extra });

test('projects.json and the registered project pages agree', () => {
  assert.doesNotThrow(() => validateProjects(projects, config.pages));
  assert.doesNotThrow(() => validateProjects([entry('one'), entry('two')], pages));
});

for (const [problem, list, message] of [
  ['a registered project is missing', [entry('one')], /disagree\. Missing: two; unknown: none/],
  ['a project has no page', [entry('one'), entry('two'), entry('three')], /Missing: none; unknown: three/],
  ['a hidden page is listed', [entry('one'), entry('two'), entry('hidden')], /unknown: hidden/],
  ['a project is listed twice', [entry('one'), entry('two'), entry('one')], /lists one twice/],
  ['a field colour is not in the palette', [entry('one', { field: 'mauve' }), entry('two')], /one has an unknown field colour "mauve"/],
  ['a project has no kind', [entry('one', { kind: '' }), entry('two')], /one needs a name and a kind/],
  ['nobody said what Igor did', [entry('one', { did: [] }), entry('two')], /one needs did: sound, music or code/],
  ['the work is not a known view', [entry('one', { did: ['sound', 'magic'] }), entry('two')], /one needs did/],
]) test(`the build refuses projects.json when ${problem}`, () => assert.throws(() => validateProjects(list, pages), message));

test('the quilt shows every project once, as one link with a readable name', () => {
  const items = quiltHtml(projects, letters).split(/\n(?=<li )/);
  assert.equal(items.length, projects.length);
  projects.forEach((project, index) => {
    const item = items[index];
    const links = item.match(/<a\b[^>]*>/g);
    assert.equal(links.length, 1, project.slug);
    assert.equal(attrValue(links[0], 'href'), `${project.slug}.html`);
    assert.equal(attrValue(links[0], 'class'), `patch field--${project.field}`);
    assert.equal(attrValue(item.match(/<li\b[^>]*>/)[0], 'data-did'), project.did.join(' '));
    assert.equal(stripTags(item), `${project.name}, ${project.kind}`);
  });
});

test('every listed project has both sizes of its cut-out', () => {
  for (const { slug } of projects) {
    for (const file of [`cut/${slug}.webp`, `cut/${slug}-s.webp`]) assert.ok(fs.existsSync(path.join(assets, file)), file);
  }
});

test('"Next" walks through every project once and comes back to the first', () => {
  const next = slug => attrValue(nextHtml(slug, projects, letters).match(/<a\b[^>]*>/)[0], 'href').replace('.html', '');
  const seen = [];
  for (let slug = projects[0].slug; !seen.includes(slug); slug = next(slug)) seen.push(slug);
  assert.deepEqual(seen, projects.map(project => project.slug));
  assert.equal(next(seen.at(-1)), seen[0]);
  // A page that is not listed hands over to the first project.
  assert.equal(next('dark-side-approaching'), seen[0]);
});

test('the "Next" strip wears the colour and the figure of the project it leads to', () => {
  projects.forEach((project, index) => {
    const html = nextHtml(projects.at(index - 1).slug, projects, letters);
    assert.ok(html.startsWith(`<a class="next field--${project.field}" href="${project.slug}.html">`), project.slug);
    assert.ok(html.includes(`src="assets/cut/${project.slug}-s.webp" alt=""`), project.slug);
    assert.equal(stripTags(html).replace(/\s+:/, ':'), `Next: ${project.name}`);
  });
});
