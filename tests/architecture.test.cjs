const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const config = require('../site.config.cjs');
const { createSiteMap } = require('../scripts/site-map.cjs');

const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');

test('every browser script and stylesheet has an owner entry in the codebase map', () => {
  const map = read('docs/CODEBASE.md');
  for (const [directory, extension] of [['src/js', '.js'], ['src/css', '.css']]) {
    for (const file of fs.readdirSync(path.join(root, directory)).filter(name => name.endsWith(extension))) {
      assert.ok(map.includes(`| \`${file}\` |`), `Say in docs/CODEBASE.md what ${directory}/${file} is for`);
    }
  }
});

test('nothing in src/ is left over: every page, layout, partial, style, script and data file is used', () => {
  const map = createSiteMap(config, root);
  assert.deepEqual(map.missing, []);
  assert.deepEqual(map.unregistered.filter(file => file.startsWith('src/')), []);
});

test('links in the working documents lead to files that exist', () => {
  for (const file of ['AGENTS.md', 'CLAUDE.md', 'HUMANIZE-GUIDE.md', 'README.md', 'docs/CODEBASE.md', 'docs/SEO.md', 'scripts/AGENTS.md', 'src/js/README.md']) {
    for (const [, target] of read(file).matchAll(/\]\(([^)#\s]+)(?:#[^)]*)?\)/g)) {
      if (/^[a-z]+:/i.test(target)) continue;
      assert.ok(fs.existsSync(path.join(root, path.dirname(file), target)), `${file} links to ${target}`);
    }
  }
});

test('colours live in one place', () => {
  const tokens = read('src/css/_tokens.css');
  const palette = Object.fromEntries([...tokens.matchAll(/--(ink|paper|red|blue|yellow|pink|green):\s*(#[0-9a-f]{6});/g)].map(match => [match[1], match[2]]));
  assert.equal(Object.keys(palette).length, 7);
  // The browser toolbar takes the field colour of the page from build.cjs.
  const toolbar = read('build.cjs').match(/const FIELD_COLOURS = \{([\s\S]*?)\};/)[1];
  assert.deepEqual(Object.fromEntries([...toolbar.matchAll(/(\w+): '(#[0-9a-f]{6})'/g)].map(match => [match[1], match[2]])), palette);
  for (const file of fs.readdirSync(path.join(root, 'src/css')).filter(name => name !== '_tokens.css')) {
    assert.doesNotMatch(read(`src/css/${file}`), /#[0-9a-f]{3,8}\b(?=[^{}]*[;}])/i, `${file}: use the colours of _tokens.css`);
  }
});
