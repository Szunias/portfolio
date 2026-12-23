/** The miniature site with one of everything the build rewrites, for byte-level
 * output checks. No real media, network, git history or dates are involved. */
const { buildFixture } = require('./build-fixture.cjs');

function outputFixture(t) {
  const fixture = buildFixture(t);
  const { write } = fixture;
  write('src/css/_fonts.css', '/* shared fonts */\n.fixture-font { font-family: serif; }');
  write('src/css/_tokens.css', ':root { --fixture-gap: 1rem; }');
  write('src/css/_chrome.css', '.fixture-nav { display: flex; gap: var(--fixture-gap); }');
  write('src/css/fixture.css', '.fixture { color: red; margin: 0; }');
  write('src/partials/site-header.html', '<header><a class="fixture-nav" href="{{ROOT}}projects.html"{{CURRENT_PROJECTS}}>Projects</a></header>');
  write('src/partials/colophon.html', '<footer><a href="{{ROOT}}Igor_Szuniewicz_CV.pdf">CV</a></footer>');
  write('src/pages/alpha.html', `<header class="field--{{FIELD}}"><h1>{{title:Alpha/Two words}}</h1><img class="figure" src="assets/cut/alpha.webp" alt="Fixture figure" fetchpriority="high"></header>
<h2 id="media">Media</h2>
<a href="UnrealEngineDemo.mp4" data-film="Alpha" data-poster="aithesiscover.png"><img src="aithesiscover.png" width="640" height="360" alt="Fixture capture"></a>
<p aria-hidden="true">{{snip:Two words}}</p>
<svg focusable="false" viewBox="0 0 10 10"><path d="M0 0"/></svg>
<a href="https://example.com/" target="_blank" rel="external">External</a>
<iframe src="https://example.com/embed"></iframe>
`);
  write('src/pages/beta.html', '<h1>{{title:Beta}}</h1><img style="color:red" src="aithesiscover.png" width="640" height="360" alt="Inline styled image">');
  fixture.json('src/data/music-tracks.json', {
    tracks: [
      { title: 'Notes & $1 > silence', artist: 'Igor "Fixture"', duration: '0:59', year: '2026', kind: 'release', note: 'One $& note', 'src-e': btoa('assets/tune.mp3') },
      { title: 'Sketch', artist: 'Igor Szuniewicz', duration: '1:01', year: '2025', kind: 'sketch', 'src-e': btoa('assets/tune.mp3') },
    ],
    picks: [{ title: 'Notes & $1 > silence', field: 'blue' }],
  });
  write('notes.html', '<!doctype html><html><head><title>Notes</title><script></script></head><body><h1>Notes</h1><a href="https://example.com/" target="_blank">External</a><img src="/aithesiscover.png" alt="Fixture"></body></html>');
  return fixture;
}

module.exports = { outputFixture };
