/* A complete miniature site in a temporary directory, assembled by the real
   build.cjs: a home page, the project index, music, three projects and a 404. */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const vm = require('node:vm');
const { createRequire } = require('node:module');

const buildFile = path.resolve(__dirname, '../../build.cjs');
const realRequire = createRequire(buildFile);
const ORIGIN = 'https://portfolio.example';
const PROJECTS = ['alpha', 'beta', 'gamma'];
const HEAD = '<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><meta name="theme-color" content="{{THEME_COLOR}}"><title><!-- TITLE --></title><meta name="description" content="<!-- DESCRIPTION -->"><link rel="canonical" href="<!-- CANONICAL -->"><meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1"><!-- OG_TAGS --><!-- CSS --><!-- SCHEMA -->';

const capital = word => word[0].toUpperCase() + word.slice(1);

function buildFixture(t, options = {}) {
  const parent = fs.mkdtempSync(path.join(fs.realpathSync.native(os.tmpdir()), 'portfolio-build-test-'));
  const root = path.join(parent, 'repo');
  t.after(() => fs.rmSync(parent, { recursive: true, force: true }));
  function write(relative, content) {
    const file = path.join(root, relative);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, content);
    return file;
  }
  const json = (relative, value) => write(relative, JSON.stringify(value));

  const pages = [['index', 'page'], ['projects', 'page'], ...PROJECTS.map(slug => [slug, 'project']), ['404', 'error'], ['music', 'page']]
    .map(([slug, layout]) => ({
      slug, layout, css: ['fixture'], js: ['fixture'], title: `Fixture ${slug}`,
      description: 'A deterministic test page for the static portfolio build, with local assets and no external requests.',
      canonical: slug === 'index' ? `${ORIGIN}/` : `${ORIGIN}/${slug}.html`,
      ogImage: `${ORIGIN}/aithesiscover.png`, ogImageAlt: 'Fixture image',
      ...(slug === '404' ? { noindex: true, sitemap: false } : {}),
    }));
  const config = { pages, staticCopy: [{ file: 'notes.html', outName: 'notes/index.html', noindex: true, sitemap: false }] };

  const shell = '<!doctype html><html lang="en"><head><!-- HEAD --></head><body class="on-{{SLUG}} field--{{FIELD}}"><!-- SITE_HEADER --><main id="main"><!-- CONTENT --></main><!-- COLOPHON --><!-- JS --></body></html>';
  for (const layout of ['page', 'error']) write(`src/layouts/${layout}.html`, shell);
  write('src/layouts/project.html', shell.replace('</main>', '</main><!-- NEXT_PROJECT -->'));
  write('src/partials/head.html', HEAD);
  for (const partial of ['site-header', 'colophon']) write(`src/partials/${partial}.html`, '');
  for (const css of ['_fonts', '_tokens', '_chrome', 'fixture']) write(`src/css/${css}.css`, '');
  write('src/js/fixture.js', 'window.fixtureLoaded = true;');

  json('src/data/letters.json', { top: -78, height: 98,
    words: Object.fromEntries([...PROJECTS.map(capital), 'Two', 'words'].map(word => [word, { x: 0, w: 96, d: 'M0 0L96 0L96 -70Z' }])) });
  json('src/data/projects.json', PROJECTS.map((slug, index) => (
    { slug, name: capital(slug), field: ['red', 'blue', 'pink'][index], kind: 'Fixture', did: ['sound'] })));
  json('src/data/music-tracks.json', {
    tracks: [{ title: 'Fixture tune', artist: 'Igor Szuniewicz', duration: '1:00', year: '2026', kind: 'release', 'src-e': btoa('assets/tune.mp3') }],
    picks: [{ title: 'Fixture tune', field: 'red' }],
  });

  write('src/pages/index.html', '<h1>Fixture</h1><a href="projects.html">All projects</a> <a href="music.html">Music</a>');
  write('src/pages/projects.html', '<h1>Projects</h1><ul data-quilt><!-- PROJECT_QUILT --></ul>');
  for (const slug of PROJECTS) write(`src/pages/${slug}.html`, `<h1>{{title:${capital(slug)}}}</h1><img class="figure" src="assets/cut/${slug}.webp" alt="">`);
  write('src/pages/404.html', '<h1>Missing</h1>');
  write('src/pages/music.html', '<h1>Music</h1><ul><!-- MUSIC_PICKS --></ul><ul><!-- MUSIC_RELEASES --></ul><ul><!-- MUSIC_SKETCHES --></ul>');
  write('notes.html', '<!doctype html><html lang="en"><head><title>Notes</title></head><body><h1>Notes</h1></body></html>');
  for (const slug of PROJECTS) for (const size of ['', '-s']) write(`src/assets/cut/${slug}${size}.webp`, 'fixture');
  for (const asset of ['src/assets/favicon-mark.ico', 'src/assets/tune.mp3', 'audioqscreenshot.png', 'transienticascreenshot.png',
    'UnrealEngineDemo.mp4', 'PythonPrototypeDemo.mp4', 'szuniewicz-ai-audio-thesis-2026.pdf', 'Igor_Szuniewicz_CV.pdf', 'Igor_Szuniewicz_CV_plain.pdf', 'aithesiscover.png']) write(asset, 'fixture');

  const module = { exports: {} };
  const localRequire = name => name === './site.config.cjs' ? config : realRequire(name);
  localRequire.main = {}; // Import the real builder; do not run its CLI entry point.
  const logs = [];
  const context = {
    module, require: localRequire, __dirname: root, __filename: buildFile, URL, Buffer,
    process: { pid: process.pid, platform: process.platform, argv: ['node', buildFile, ...(options.check ? ['--check'] : [])] },
    console: Object.fromEntries(['log', 'warn', 'error'].map(level => [level, (...args) => logs.push(args.join(' '))])),
  };
  vm.runInNewContext(fs.readFileSync(buildFile, 'utf8'), context, { filename: buildFile });
  return { root, parent, config, write, json, logs, build: module.exports };
}

module.exports = { buildFixture };
