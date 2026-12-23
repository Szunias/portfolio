const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { buildFixture } = require('./helpers/build-fixture.cjs');

function previousDist(fixture) {
  fixture.write('dist/previous.txt', 'last successful build');
}
function preserved(fixture) {
  assert.equal(fs.readFileSync(path.join(fixture.root, 'dist/previous.txt'), 'utf8'), 'last successful build');
}

function fileSymlink(t, target, link) {
  try {
    fs.symlinkSync(target, link);
    return true;
  } catch (error) {
    if (process.platform !== 'win32' || error.code !== 'EPERM') throw error;
    t.skip('Creating file symlinks requires Windows Developer Mode or elevated permissions');
    return false;
  }
}

test('importing the builder has no publication side effects', t => {
  const fixture = buildFixture(t);
  assert.equal(typeof fixture.build.buildPage, 'function');
  assert.equal(fs.existsSync(path.join(fixture.root, 'dist')), false);
  assert.deepEqual(fixture.logs, []);
});

test('404 scripts and styles resolve from the site root at any missing URL', t => {
  const {build,config} = buildFixture(t);
  const html = build.buildPage(config.pages.find(page => page.slug === '404'));
  const script = html.match(/<script src="([^"]+)"/)[1];
  const css = html.match(/<link rel="stylesheet" href="([^"]+)"/)[1];
  for (const url of ['https://portfolio.example/missing','https://portfolio.example/a/b/missing/']) {
    for (const asset of [script, css]) assert.match(new URL(asset, url).pathname, /^\/assets\//);
  }
});

test('ordinary pages keep relative browser asset URLs', t => {
  const {build,config} = buildFixture(t);
  const html = build.buildPage(config.pages[0]);
  assert.match(html, /<script src="assets\//);
  assert.match(html, /<link rel="stylesheet" href="assets\//);
});

test('the complete fixture build validates and publishes pages and static files', t => {
  const f = buildFixture(t);
  f.build.main();
  for (const file of ['index.html','projects.html','alpha.html','404.html','music.html','notes/index.html','favicon.ico','sitemap.xml','robots.txt']) {
    assert.ok(fs.existsSync(path.join(f.root, 'dist', file)), file);
  }
  assert.match(f.logs.join('\n'), /generated HTML validated/);
});

test('check-only validates without replacing the previous output', t => {
  const f = buildFixture(t, {check:true});
  previousDist(f);
  f.build.main();
  preserved(f);
  assert.deepEqual(fs.readdirSync(path.join(f.root, 'dist')), ['previous.txt']);
  assert.equal(fs.readdirSync(f.root).some(name => name.startsWith('.dist-tmp-')), false);
});

test('staticCopy cannot publish a symlink to a file outside the repository', t => {
  const f = buildFixture(t);
  previousDist(f);
  const external = path.join(f.parent, 'private.html');
  fs.writeFileSync(external, '<p>private fixture canary</p>');
  fs.unlinkSync(path.join(f.root, 'notes.html'));
  if (!fileSymlink(t, external, path.join(f.root, 'notes.html'))) return;
  assert.throws(() => f.build.main(), /symbolic link|outside the repository/);
  preserved(f);
});

test('staticCopy checks symlinked parent directories, not only the final file', t => {
  const f = buildFixture(t);
  previousDist(f);
  const external = path.join(f.parent, 'private');
  fs.mkdirSync(external);
  fs.writeFileSync(path.join(external, 'page.html'), '<p>private fixture canary</p>');
  fs.symlinkSync(external, path.join(f.root, 'linked'), 'junction');
  f.config.staticCopy[0].file = 'linked/page.html';
  assert.throws(() => f.build.main(), /outside the repository/);
  preserved(f);
});

test('the asset-tree root cannot be a symlink to an external directory', t => {
  const f = buildFixture(t);
  previousDist(f);
  fs.rmSync(path.join(f.root, 'src/assets'), {recursive:true});
  const external = path.join(f.parent, 'private');
  fs.mkdirSync(external);
  fs.writeFileSync(path.join(external, 'canary.txt'), 'private fixture canary');
  fs.writeFileSync(path.join(external, 'favicon-mark.ico'), 'fixture');
  fs.symlinkSync(external, path.join(f.root, 'src/assets'), 'junction');
  assert.throws(() => f.build.main(), /symbolic link|outside the repository/);
  preserved(f);
});

test('nested asset symlinks fail explicitly rather than being silently omitted', t => {
  const f = buildFixture(t);
  const real = f.write('src/assets/real.txt', 'safe fixture');
  if (!fileSymlink(t, real, path.join(f.root, 'src/assets/link.txt'))) return;
  assert.throws(() => f.build.main(), /Unsupported source asset|symbolic link/);
});

test('normal nested assets are copied byte-for-byte', t => {
  const f = buildFixture(t);
  const bytes = Buffer.from([0, 1, 128, 255]);
  f.write('src/assets/nested/sample.bin', bytes);
  f.build.main();
  assert.deepEqual(fs.readFileSync(path.join(f.root, 'dist/assets/nested/sample.bin')), bytes);
});

test('media publication follows source references, preserves runtime assets and licences', t => {
  const f = buildFixture(t);
  f.write('src/assets/retired.mp4', 'offline');
  f.write('src/assets/clock/sound.mp3', 'runtime');
  f.write('src/assets/fonts/OFL.txt', 'licence');
  f.config.pages[0].assets = ['assets/clock/sound.mp3'];
  f.build.main();
  const assets = path.join(f.root, 'dist/assets');
  assert.equal(fs.existsSync(path.join(assets, 'retired.mp4')), false);
  assert.equal(fs.readFileSync(path.join(assets, 'clock/sound.mp3'), 'utf8'), 'runtime');
  assert.equal(fs.readFileSync(path.join(assets, 'fonts/OFL.txt'), 'utf8'), 'licence');
  f.config.pages[0].assets.push('assets/missing.webp');
  assert.throws(() => f.build.main(), /Referenced asset not found: assets\/missing.webp/);
});

test('static media mappings take precedence over a referenced archive file', t => {
  const f = buildFixture(t);
  f.write('old/film.mp4', 'archived');
  f.write('src/assets/film.mp4', 'streamable');
  f.config.staticCopy.push({ file: 'src/assets/film.mp4', outName: 'old/film.mp4', sitemap: false });
  f.config.pages[0].assets = ['old/film.mp4'];
  f.build.main();
  assert.equal(fs.readFileSync(path.join(f.root, 'dist/old/film.mp4'), 'utf8'), 'streamable');
  assert.equal(fs.existsSync(path.join(f.root, 'dist/assets/film.mp4')), false);
});

test('non-file staticCopy sources fail before publication', t => {
  const f = buildFixture(t);
  previousDist(f);
  f.config.staticCopy[0].file = 'src/assets';
  assert.throws(() => f.build.main(), /must be a file/);
  preserved(f);
});

test('music metadata remains text through the complete page transformation pipeline', t => {
  const f = buildFixture(t);
  const title = '<details open ontoggle=window.__audit=1//"';
  f.json('src/data/music-tracks.json', {
    tracks: [{ title, artist: title, duration: '1:00', year: '2026', kind: 'release', note: title, 'src-e': btoa('assets/tune.mp3') }],
    picks: [{ title, field: 'red' }],
  });
  const html = f.build.buildPage(f.config.pages.find(page => page.slug === 'music'));
  assert.doesNotMatch(html, /<details\b/);
  assert.equal(html.split('&lt;details open ontoggle=window.__audit=1//&quot;').length - 1, 7); // note once, the rest in both lists
});

test('Windows launcher uses the same dependency-free preview server', () => {
  const bat = fs.readFileSync(path.resolve(__dirname, '../serve.bat'), 'utf8');
  assert.doesNotMatch(bat, /\bnpx\b|\bhttp-server\b/);
  assert.match(bat, /call node scripts[\\/]serve-dist\.cjs/);
  assert.match(bat, /set "PORT=8080"/);
});

for (const [name, markup, problem] of [
  ['a mistyped build marker', '<!-- PROJECT_QUILTS -->', /unresolved build placeholder <!-- PROJECT_QUILTS -->/],
  ['a mistyped template token', '<p>{{FEILD}}</p>', /unresolved build placeholder \{\{FEILD\}\}/],
  ['a link to a page that does not exist', '<a href="delta.html">Delta</a>', /Missing local asset|broken local page link delta\.html/],
  ['a film poster that does not exist', '<a href="UnrealEngineDemo.mp4" data-film="Film" data-poster="assets/none.webp">Film</a>', /Referenced asset not found: assets\/none\.webp/],
  ['captions that do not exist', '<a href="UnrealEngineDemo.mp4" data-film="Film" data-captions="assets/none.vtt">Film</a>', /none\.vtt/],
  ['a video in the page without a poster', '<video controls preload="none" aria-label="Film" src="UnrealEngineDemo.mp4"></video>', /controls video missing poster/],
  ['a video in the page that loads before it is asked for', '<video controls poster="aithesiscover.png" aria-label="Film" src="UnrealEngineDemo.mp4"></video>', /must use preload="none"/],
]) {
  test(`the build stops on ${name}`, t => {
    const f = buildFixture(t);
    previousDist(f);
    f.write('src/pages/gamma.html', `<h1>{{title:Gamma}}</h1>${markup}`);
    assert.throws(() => f.build.main(), problem);
    preserved(f);
  });
}

test('a project missing from projects.json stops the build before anything is written', t => {
  const f = buildFixture(t);
  previousDist(f);
  f.json('src/data/projects.json', []);
  assert.throws(() => f.build.main(), /projects\.json and site\.config\.cjs disagree\. Missing: alpha, beta, gamma/);
  preserved(f);
});

test('an image with sizes must also carry a srcset', t => {
  const f = buildFixture(t);
  f.write('src/assets/frame-640.webp', 'fixture');
  f.write('src/assets/frame.webp', 'fixture');
  const page = srcset => `<h1>gamma</h1><img src="assets/frame.webp"${srcset} sizes="100vw" width="1280" height="720" alt="A frame">`;
  f.write('src/pages/gamma.html', page(' srcset="assets/frame-640.webp 640w, assets/frame.webp 1280w"'));
  f.build.main();
  f.write('src/pages/gamma.html', page(''));
  assert.throws(() => f.build.main(), /gamma\.html: image has sizes without srcset/);
});
