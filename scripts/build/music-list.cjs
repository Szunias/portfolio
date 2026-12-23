/** The music page from src/data/music-tracks.json: a few picks as large paper
 * strips, then every release and sketch as plain rows. File addresses stay
 * encoded, as they always were; src/js/tape.js decodes them. */
const { escAttr } = require('./html-utils.cjs');

const REQUIRED = ['title', 'artist', 'duration', 'year', 'kind', 'src-e'];
const KINDS = ['release', 'sketch'];

function validateMusic(catalog) {
  if (!Array.isArray(catalog.tracks) || !catalog.tracks.length) throw new Error('Music catalog must contain tracks');
  const titles = new Set();
  for (const track of catalog.tracks) {
    if (!track || REQUIRED.some(field => typeof track[field] !== 'string' || !track[field].trim())) {
      throw new Error(`Music track "${track?.title || '?'}" is missing ${REQUIRED.filter(field => !track?.[field]).join(', ')}`);
    }
    if (titles.has(track.title)) throw new Error(`Duplicate music catalog title: ${track.title}`);
    if (!KINDS.includes(track.kind)) throw new Error(`Unknown kind for ${track.title}: ${track.kind}`);
    titles.add(track.title);
  }
  if (!Array.isArray(catalog.picks) || !catalog.picks.length) throw new Error('Music catalog must name its picks');
  for (const pick of catalog.picks) {
    if (!titles.has(pick.title)) throw new Error(`Music pick refers to an unknown track: ${pick.title}`);
  }
}

const label = track => track.name || track.title;

function button(track, className, inner) {
  return `<button class="${className}" type="button" data-tape="${escAttr(label(track))}" data-artist="${escAttr(track.artist)}" data-src-e="${escAttr(track['src-e'])}"${track.page ? ` data-page="${escAttr(track.page)}"` : ''}>${inner}</button>`;
}

function pick({ title, field }, catalog) {
  const track = catalog.tracks.find(entry => entry.title === title);
  const note = track.note ? `<span class="tape__note">${escAttr(track.note)}</span>` : '';
  return `<li>${button(track, `tape field--${field}`, `<span><b>${escAttr(label(track))}</b>${note}</span><span>${track.duration}</span>`)}</li>`;
}

function row(track) {
  return `<li>${button(track, 'row', `<span>${escAttr(label(track))}${track.by ? ` (${escAttr(track.by)})` : ''}</span><span>${track.duration}</span>`)}</li>`;
}

function injectMusic(content, catalog) {
  validateMusic(catalog);
  const rows = kind => catalog.tracks.filter(track => track.kind === kind).map(row).join('\n');
  return content
    .replace('<!-- MUSIC_PICKS -->', () => catalog.picks.map(entry => pick(entry, catalog)).join('\n'))
    .replace('<!-- MUSIC_RELEASES -->', () => rows('release'))
    .replace('<!-- MUSIC_SKETCHES -->', () => rows('sketch'));
}

module.exports = { injectMusic, validateMusic };
