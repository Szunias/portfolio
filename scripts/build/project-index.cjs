/** Everything that is generated from src/data/projects.json: the quilt on the
 * projects page, each project's field colour and the "next" strip. The order of
 * the file is the order on the site, and "next" walks it in a circle. */
const path = require('node:path');
const fs = require('node:fs');
const { snipHtml } = require('./lettering.cjs');

const PROJECTS_SOURCE = 'src/data/projects.json';
const ROOT = path.join(__dirname, '..', '..');
const FIELDS = new Set(['paper', 'ink', 'red', 'blue', 'yellow', 'pink', 'green']);
const WORK = new Map([['sound', 'Sound'], ['music', 'Music'], ['code', 'Code']]);

function escapeHtml(text) {
  return String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
}

function loadProjects(root = ROOT) {
  return JSON.parse(fs.readFileSync(path.join(root, PROJECTS_SOURCE), 'utf8'));
}

function validateProjects(projects, pages) {
  const slugs = projects.map(project => project.slug);
  const twice = slugs.find((slug, index) => slugs.indexOf(slug) !== index);
  if (twice) throw new Error(`${PROJECTS_SOURCE} lists ${twice} twice`);
  const published = pages.filter(page => page.layout === 'project' && !page.noindex).map(page => page.slug);
  const missing = published.filter(slug => !slugs.includes(slug));
  const unknown = slugs.filter(slug => !published.includes(slug));
  if (missing.length || unknown.length) {
    throw new Error(`${PROJECTS_SOURCE} and site.config.cjs disagree. Missing: ${missing.join(', ') || 'none'}; unknown: ${unknown.join(', ') || 'none'}`);
  }
  for (const project of projects) {
    if (!project.name || !project.kind) throw new Error(`${project.slug} needs a name and a kind`);
    if (!FIELDS.has(project.field)) throw new Error(`${project.slug} has an unknown field colour "${project.field}"`);
    if (!project.did?.length || project.did.some(work => !WORK.has(work))) throw new Error(`${project.slug} needs did: sound, music or code`);
  }
}

function figureTag(slug, attributes) {
  return `<img class="figure" src="assets/cut/${slug}-s.webp" alt=""${attributes}>`;
}

function quiltHtml(projects, letters) {
  return projects.map((project, index) => `<li data-did="${project.did.join(' ')}"><a class="patch field--${project.field}" href="${project.slug}.html">
${figureTag(project.slug, index < 10 ? '' : ' loading="lazy"')}
<span class="patch__name"><span class="vh">${escapeHtml(project.name)}, </span>${snipHtml(project.short || project.name, letters)}</span>
<span class="patch__kind">${escapeHtml(project.kind)}</span>
</a></li>`).join('\n');
}

function nextHtml(slug, projects, letters) {
  const at = projects.findIndex(project => project.slug === slug);
  // A page that is not listed (noindex) hands over to the first project.
  const next = projects[(at + 1) % projects.length];
  return `<a class="next field--${next.field}" href="${next.slug}.html">
<span class="next__text"><span>Next<span class="vh">: ${escapeHtml(next.name)}</span></span>${snipHtml(next.short || next.name, letters)}</span>
${figureTag(next.slug, ' loading="lazy"')}
</a>`;
}

module.exports = { PROJECTS_SOURCE, loadProjects, validateProjects, quiltHtml, nextHtml };
