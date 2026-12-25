#!/usr/bin/env node
/**
 * The 2026 showreel as a paper collage.
 *
 *   node showreel/render-paper.cjs            everything (cleaned clips are kept and reused)
 *   node showreel/render-paper.cjs --paper    after changing words, times or cut-outs
 *   node showreel/render-paper.cjs --stills   only pictures of every paper piece, for looking at
 *   node showreel/render-paper.cjs --only=ray one clip, the others are copied from the present film
 *
 * The edit, its timing and its sound are those of editorial-v3: this script never
 * decodes the audio, it copies the AAC stream. It replaces the picture of the old
 * captions with paper pieces described in paper.json.
 *
 *   1. picture  every clip without its old caption: from its own film where that is
 *               in the repository, otherwise cleaned by clean-captions.py
 *   2. paper    Playwright photographs each stepped pose as a transparent PNG
 *   3. film     ffmpeg lays the poses on the picture and encodes clip by clip
 *   4. checks   frame count, the audio checksum, the file size, and no picture that flashes up;
 *               only then does the new film replace the present one
 *
 * Needs ffmpeg, Playwright, and for the first run Python with numpy and
 * opencv-contrib-python-headless (PYTHON=/path/to/python).
 */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const { spawn, execFileSync } = require('node:child_process');

const HERE = __dirname;
const ROOT = path.resolve(HERE, '..');
const plan = JSON.parse(fs.readFileSync(path.join(HERE, 'paper.json'), 'utf8'));
const letters = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/letters.json'), 'utf8'));

const WIDTH = 1920;
const HEIGHT = 1080;
const FPS = 60;
const FRAMES = 8955;
const WORK = process.env.REEL_WORK || path.join(HERE, 'build', 'paper');
const OLD = path.join(HERE, 'output/igor-szuniewicz-showreel-2026-editorial-v3.mp4');
const OLDER = path.join(HERE, 'output/igor-szuniewicz-showreel-2026-editorial-v2.mp4'); // same edit from 0:30 on, starts 1800 frames later
const OUT = path.join(HERE, 'output/igor-szuniewicz-showreel-2026-paper.mp4');
const POSTER = path.join(HERE, 'output/paper-poster.webp');
const WORKERS = Number(process.env.REEL_THREADS || 3);
const CRF = process.env.REEL_CRF || '24.5';
const frame = seconds => Math.round(seconds * FPS);

/* First and last frame of each clip, from the resolved v3 timeline.
   caption: seconds in the clip between which the old caption was on screen.
   cuts, textured: first frames of shots, and frames of a shot with nothing but fine texture.
   trim: a black band or a window's edge left from the screen recording is cut off.
   olderFrom: v2 had its own title over the start of Shadow Frames; use only v3 before this frame. */
const CLIPS = [
  { id: 'one-means-wait', from: 0, to: 960 },
  { id: 'frankenstahl', from: 960, to: 1800 },
  { id: 'shadowframes', from: 1800, to: 2760, dark: true, clean: { caption: [0.64, 15.96], cuts: [182, 192, 200], olderFrom: 220 } },
  { id: 'nottoday', from: 2760, to: 3842, trim: '1874:1054:22:22', clean: { caption: [0.1, 17.993], cuts: [] } },
  { id: 'pausedeserve', from: 3842, to: 5147, dark: true, trim: '1898:1068:10:0', clean: { caption: [0.1, 21.71], cuts: [96] } },
  { id: 'transientica', from: 5147, to: 5867, clean: { caption: [0.1, 11.96], cuts: [293, 310] } },
  { id: 'audioq', from: 5867, to: 6707 },
  { id: 'akantilado', from: 6707, to: 7875, clean: { caption: [0.1, 19.427], cuts: [271, 518, 643, 768, 900, 991, 993, 1166], textured: [[518, 643]] } },
  { id: 'ray', from: 7875, to: FRAMES }, // the closing card is laid over its last frames
];

/* ------------------------------------------------------------------ paper */

const MIME = { '.webp': 'image/webp', '.woff2': 'font/woff2' };
const dataUri = file => `data:${MIME[path.extname(file)]};base64,${fs.readFileSync(file, 'base64')}`;
const cutFile = name => path.join(ROOT, 'src/assets/cut', `${name}.webp`);

/** Inks and text colours come from the site's own tokens. */
function siteFields() {
  const css = fs.readFileSync(path.join(ROOT, 'src/css/_tokens.css'), 'utf8');
  const ink = Object.fromEntries([...css.matchAll(/--(\w+):\s*(#[0-9a-f]{6})/gi)].map(m => [m[1], m[2]]));
  const fields = {};
  for (const [, name, body] of css.matchAll(/\.field--(\w+)\s*\{([^}]+)\}/g)) {
    const pick = key => ink[body.match(new RegExp(`--${key}:\\s*var\\(--(\\w+)\\)`))[1]];
    fields[name] = { field: pick('field'), on: pick('on'), big: pick('big') };
  }
  return { ink, fields };
}
const { ink, fields } = siteFields();
const projects = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/projects.json'), 'utf8'));
const fieldOf = slug => fields[projects.find(p => p.slug === slug).field];

/** Words in the site's scissor-cut letters; size is the height of the letter box in px. */
function cut(text, size, color) {
  return `<span class="cut" style="gap:${size * 0.2}px;color:${color}">${text.split(' ').map(word => {
    const shape = letters.words[word];
    if (!shape) throw new Error(`No cut letters for "${word}". Run scripts/make-letters.cjs "${word}"`);
    const w = shape.w + 2;
    return `<svg viewBox="${shape.x - 1} ${letters.top} ${w} ${letters.height}" style="height:${size}px;width:${w / letters.height * size}px"><path d="${shape.d}"/></svg>`;
  }).join('')}</span>`;
}
/** Highest and lowest point of a cut word or line, measured from the top of its letter box. */
const cutReach = (text, size) => {
  const ys = text.split(' ').flatMap(word => [...letters.words[word].d.matchAll(/-?[\d.]+\s+(-?[\d.]+)/g)].map(m => Number(m[1])));
  return [Math.min(...ys), Math.max(...ys)].map(y => (y - letters.top) / letters.height * size);
};
const cutWidth = (text, size) => text.split(' ')
  .reduce((sum, word, i) => sum + (letters.words[word].w + 2) / letters.height * size + (i ? size * 0.2 : 0), 0);

const STYLE = () => `
@font-face{font-family:P;font-weight:400;src:url(${dataUri(path.join(ROOT, 'src/assets/fonts/poltawski-latin-400.woff2'))})}
@font-face{font-family:P;font-weight:700;src:url(${dataUri(path.join(ROOT, 'src/assets/fonts/poltawski-latin-700.woff2'))})}
*{box-sizing:border-box;margin:0}
html,body{background:transparent}
body{width:${WIDTH}px;height:${HEIGHT}px;overflow:hidden;position:relative;font-family:P;font-variant-numeric:lining-nums}
.piece{position:absolute;inset:0;visibility:hidden}
.shape,.at,img{position:absolute;display:block}
.shape{inset:0}
img{height:auto;filter:drop-shadow(calc(4px + var(--lift,0)*1px) calc(7px + var(--lift,0)*1.7px) 0 rgb(22 17 19/.3))}
.cut{display:flex}
.cut svg{fill:currentColor;overflow:visible;flex:none;display:block}
.line{white-space:nowrap;line-height:1.22}`;

const at = (x, y, html) => `<div class="at" style="left:${x}px;top:${y}px">${html}</div>`;
const line = (text, size, color, extra = '') => `<div class="line" style="font-size:${size}px;color:${color};${extra}">${text}</div>`;
const outline = points => `polygon(${points.map(([x, y]) => `${x}px ${y}px`).join(',')})`;

/** A flat piece of coloured paper. drop gives it a hard shadow, for lying on film. */
function sheet(points, color, drop = 0) {
  const shadow = drop && `<div class="shape" style="background:${ink.ink};opacity:.45;clip-path:${outline(points.map(([x, y]) => [x + drop * 0.45, y + drop]))}"></div>`;
  return `${shadow || ''}<div class="shape" style="background:${color};clip-path:${outline(points)}"></div>`;
}

const size = name => {
  const file = fs.readFileSync(cutFile(name)); // width and height from the WebP header
  const kind = file.toString('latin1', 12, 16);
  if (kind === 'VP8X') return [1 + file.readUIntLE(24, 3), 1 + file.readUIntLE(27, 3)];
  if (kind === 'VP8L') { const b = file.readUInt32LE(21); return [1 + (b & 0x3fff), 1 + ((b >> 14) & 0x3fff)]; }
  return [file.readUInt16LE(26) & 0x3fff, file.readUInt16LE(28) & 0x3fff];
};
const tall = (name, w) => w * size(name)[1] / size(name)[0];
const figure = (name, x, y, w, flip) => `<img src="${dataUri(cutFile(name))}" style="left:${x}px;top:${y}px;width:${w}px${flip ? ';transform:scaleX(-1)' : ''}">`;

/* A piece is some HTML and a list of poses. A pose holds until the next one:
   nothing is ever eased. x, y in px, r in degrees, s scale, lift for the shadow. */
const STEP = 5; // frames a pose lasts while something moves, close to the site's 90 ms

/** Laid on the table: comes down in three poses and touches it at frame f. */
const lay = (f, r = 0) => [
  { f: f - 2 * STEP, s: 1.26, r: r + 11, x: 34, y: -58, lift: 22 },
  { f: f - STEP, s: 1.08, r: r - 5, x: -8, y: -14, lift: 9 },
  { f, r },
];
const steps = (f, list) => list.map((pose, i) => ({ f: f + i * STEP, ...pose }));
const gone = f => ({ f, hide: true });

const SCENES = {};

SCENES['one-means-wait'] = () => {
  const o = plan.opening;
  const [mouth, keys, out] = [o.mouth, o.keys, o.out].map(frame);
  const paper = [[-900, -20], [1062, -20], [985, 1100], [-900, 1100]];
  const drop = (f, r) => [...steps(f, [{ y: 90, r }, { y: 260, r }, { y: 520, r }]), gone(f + 3 * STEP)];
  const block = (f, html, origin, y, r) => ({ html, origin, // it lands together with its figure
    poses: [...steps(f - 2 * STEP, [{ y, r }, { y: y / 3, r: -r / 3 }, {}]), ...steps(out + STEP, [{ y: 120 }, { y: 340 }]), gone(out + 3 * STEP)] });
  // the mouth stays open and says one short sound on every beat of the gate
  const mw = 440;
  const spoken = o.talk.map(frame).map((f, i) => [i % 2 ? 'transientica-3' : 'transientica-2', f - 3, f + 4]);
  const poses = { transientica: lay(mouth, -3), 'transientica-2': [], 'transientica-3': [] };
  for (const [name, from, to] of spoken) {
    poses.transientica.push(gone(from), { f: to, r: -3 });
    poses[name].push({ f: from, r: -3 }, gone(to));
  }
  poses.transientica.push(...drop(out, -3));
  return [
    { html: sheet(paper, ink.paper, 18)
        + at(62, 52, cut(o.name[0], 262, ink.ink)) + at(64, 288, cut(o.name[1], 176, ink.ink))
        + at(70, 474, line(o.line, 58, ink.ink)),
      // on the table from the very first frame: that frame is also the thumbnail
      poses: [{ f: 0 }, ...steps(out + 3 * STEP, [{ x: -90 }, { x: -300 }, { x: -640 }, { x: -980 }]), gone(out + 7 * STEP)] },
    block(mouth, sheet([[-60, 622], [560, 582], [520, 1140], [-60, 1140]], ink.red), '260px 860px', 380, -5),
    block(keys, sheet([[556, 582], [1108, 546], [1144, 1140], [512, 1140]], ink.yellow, 14), '830px 860px', 420, 6),
    ...Object.keys(poses).map(name => ({ html: figure(name, 66, 836 - tall(name, mw) / 2, mw), origin: '286px 836px', poses: poses[name] })),
    { html: figure('music', 640, 536, 428), origin: '854px 806px', poses: [...lay(keys, 4), ...drop(out, 4)] },
    ...strip(plan.strips.find(s => s.clip === 'one-means-wait'), 0),
  ];
};

/** Words on one piece of paper: a cut title, then plain lines under its lowest point.
    Returns the HTML for a panel whose top edge is at y = 0, and how much room it takes. */
function words(titles, size, color, pad, groups) {
  const x = 62;
  let html = '';
  let box = pad - cutReach(titles[0], size)[0];
  let y = 0;
  for (const title of titles) {
    html += at(x, box, cut(title, size, color.big));
    y = box + cutReach(title, size)[1];
    box += size * 0.86; // the leading of the site's stacked titles
  }
  let width = Math.max(...titles.map(t => cutWidth(t, size)));
  for (const [list, px, lead, gap] of groups) {
    if (!list.length) continue;
    const caps = (lead - (type.up + type.down) * px) / 2 + (type.up - type.caps) * px; // from the line box to its capitals
    html += at(x + 4, y + gap - caps, list.map(t => line(t, px, color.on, `line-height:${lead}px`)).join(''));
    y += gap + type.caps * px + (list.length - 1) * lead;
    width = Math.max(width, ...list.map(t => measured(t, px) + 4));
  }
  return { html, right: x + width, h: Math.round(y + pad) };
}

/** A paper label that lies on the film with its left end outside the picture. */
function label(content, w, top, f) {
  const { h, html } = content;
  const outer = grow => [[-900, top + 24 - grow], [w + grow, top - grow], [w - 38 + grow, top + h + grow], [-900, top + h + 16 + grow]];
  // black paper on a dark film needs a cut edge to be seen
  return (f.field === ink.ink ? sheet(outer(6), ink.paper, 14) + sheet(outer(0), f.field) : sheet(outer(0), f.field, 14)) + at(0, top, html);
}
const FLOOR = 1034; // the lower edge of every label
const arrive = (f, width) => steps(f, [-0.7, -0.36, -0.14, -0.03, 0].map(x => ({ x: x * width })));

/** The label of a clip: a panel of its field colour with what Igor did, for a few seconds.
    When it goes, a small tab with the name and other people's credits stays to the end of the clip. */
function strip(s, from) {
  const f = fieldOf(s.clip);
  const start = frame(s.in) - from;
  const end = frame(s.out) - from;
  const credit = s.credit || [];
  const fig = s.figure;
  const panel = words(s.title, s.size, f, 42, [[s.line, 56, 68, 30], [credit, 44, 54, 32]]);
  const top = s.top ?? FLOOR - panel.h;
  const w = s.width || Math.round(panel.right + 58);
  const height = tall(fig.name, fig.w);
  const [fx, fy] = [fig.x, top + fig.y];
  const width = Math.max(w, fx + fig.w) + 40;
  const leaves = s.out < CLIPS.find(c => c.id === s.clip).to / FPS - 0.01;
  const exit = r => (leaves ? [...steps(end, [-0.08, -0.34, -0.72].map(x => ({ x: x * width, r }))), gone(end + 3 * STEP)] : []);
  const pieces = [{ html: label(panel, w, top, f), poses: [...arrive(start, width), ...exit(0)] }];
  if (leaves) {
    const small = words([s.title.join(' ')], 72, f, 32, [[s.after || credit, 44, 54, 26]]);
    const sw = Math.round(small.right + 68);
    pieces.push({ html: label(small, sw, FLOOR - small.h, f), poses: arrive(end + 3 * STEP, sw + 20) });
  }
  const r = fig.r || 0;
  const origin = `${fx + fig.w / 2}px ${fy + height / 2}px`;
  if (!s.beat) {
    pieces.push({ html: figure(fig.name, fx, fy, fig.w, fig.flip), origin, poses: [...lay(start + 6 * STEP, r), ...exit(r)] });
    return pieces;
  }
  // the mouth makes the sound the game has just heard: one shape for a whole beat, tilted on its second half
  const poses = Object.fromEntries(s.beat.poses.map(name => [name, []]));
  for (let i = 0; s.beat.from + i * s.beat.every < s.out - 0.2; i++) {
    const [on, half, off] = [i, i + 0.5, i + 1].map(n => frame(s.beat.from + n * s.beat.every) - from);
    const list = poses[s.beat.poses[i % s.beat.poses.length]];
    list.push(...(i ? [{ f: on, r }] : lay(on, r)), { f: half, r: r + 3 });
    if (s.beat.from + (i + 1) * s.beat.every < s.out - 0.2) list.push(gone(off));
  }
  for (const [name, list] of Object.entries(poses)) {
    pieces.push({ html: figure(name, fx, fy + (height - tall(name, fig.w)) / 2, fig.w), origin, poses: list });
  }
  return pieces;
}

/** The AudioQ dial in layers, so that only its knob turns under a light that stays put. */
function dial(fig, land, first, turns) {
  const svg = fs.readFileSync(path.join(ROOT, `src/assets/cut/${fig.name}.svg`), 'utf8');
  const parts = svg.match(/^(<svg.*?<\/defs>)(.*?)<path transform="translate\((\S+) (\S+)\)" (.*?\/>)(.*?)(<path transform="translate.*)(<path [^>]*\/>)<\/svg>\s*$/s);
  if (!parts) throw new Error(`${fig.name}.svg no longer has a plate, a knob on its shadow, a cap on its shadow and a pointer.`);
  const [, head, plate, sx, sy, shadow, knob, cap, pointer] = parts;
  const [left, up, side] = svg.match(/viewBox="(\S+) (\S+) (\S+)/).slice(1).map(Number);
  const k = fig.w / side;
  const origin = `${fig.x + (900 - left) * k}px ${fig.y + (900 - up) * k}px`; // everything is drawn around 900, 900
  const layer = (body, extra = '') => at(fig.x, fig.y, `${head.replace('<svg', `<svg style="display:block;width:${fig.w}px;overflow:visible;${extra}"`)}${body}</svg>`);
  const angle = number => (number - 7) * 32; // it is drawn pointing at 7
  const turning = [];
  let now = angle(first);
  for (const [t, number] of turns) {
    const next = angle(number);
    turning.push(...steps(t, [now + (next - now) * 0.4, next + Math.sign(next - now) * 7, next].map(r => ({ r }))));
    now = next;
  }
  const still = lay(land, 0);
  const turned = (x = 0, y = 0) => [...still.map(p => ({ ...p, r: p.r + angle(first) })), ...turning].map(p => ({ ...p, x: (p.x || 0) + x * k, y: (p.y || 0) + y * k }));
  return [
    { html: layer(plate, 'filter:drop-shadow(4px 7px 0 rgb(22 17 19/.3))'), origin, poses: still },
    { html: layer(`<path ${shadow}`), origin, poses: turned(Number(sx), Number(sy)) },
    { html: layer(knob), origin, poses: turned() },
    { html: layer(cap), origin, poses: still },
    { html: layer(pointer), origin, poses: turned() },
  ];
}

/** AudioQ is a window on a screen, so its clip is laid out like a page. */
SCENES.audioq = clip => {
  const s = plan.page;
  const f = fieldOf(s.clip);
  const start = frame(s.in) - clip.from;
  const top = 110;
  const text = words([s.title], s.size, f, 42, [[s.line, 56, 68, 34]]);
  const [title, sentence] = [text.html.slice(0, text.html.indexOf('<div class="at"', 1)), text.html.slice(text.html.indexOf('<div class="at"', 1))];
  const slide = [{ x: -520 }, { x: -260 }, { x: -70 }, {}];
  return [
    { html: at(0, top, title), poses: steps(start + STEP, slide) },
    { html: at(0, top, sentence), poses: steps(start + 3 * STEP, slide) },
    ...dial(s.figure, start + 42, s.dial, s.turns.map(([t, number]) => [frame(t) - clip.from, number])),
  ];
};

SCENES.ray = clip => {
  const c = plan.closing;
  const start = frame(c.in) - clip.from;
  const pieces = strip(plan.strips.find(s => s.clip === 'ray'), clip.from);
  const size1 = 238;
  const nameX = (WIDTH - cutWidth(c.name, size1)) / 2;
  pieces.push({
    html: sheet([[-20, -700], [1940, -700], [1940, 700], [-20, 760]], ink.paper)
      + at(nameX, 32, cut(c.name, size1, ink.ink))
      + at(nameX + 10, 268, line(c.url, 100, ink.ink, 'font-weight:700'))
      + at(nameX + 14, 398, c.line.map(t => line(t, 54, ink.ink)).join('')),
    poses: steps(start, [{ y: -560 }, { y: -330 }, { y: -150 }, { y: -40 }, {}]),
  });
  // the cast: one field each, slanted seams as on the site
  const seams = [-30, ...c.cast.map(actor => actor.to)];
  const top = i => 590 - (seams[i] + 30) * 0.03;
  c.cast.forEach((actor, i) => {
    const [a, b] = [seams[i], seams[i + 1]];
    const lean = i % 2 ? 16 : -16;
    const next = i % 2 ? -16 : 16;
    const middle = (a + b) / 2;
    const h = tall(actor.name, actor.w);
    const floor = 1100;
    pieces.push({
      html: sheet([[a + lean * (i ? 1 : 0), top(i)], [b + next + 2, top(i + 1)], [b - next + 2, 1100], [a - lean, 1100]], fieldOf(actor.clip).field),
      poses: steps(start + (i % 3), [{ y: 460 }, { y: 270 }, { y: 120 }, { y: 30 }, {}]),
    });
    const x = middle - actor.w / 2 + (actor.dx || 0);
    const enter = start + 5 * STEP + i * STEP;
    const bow = frame(c.bow) - clip.from + i * 3;
    pieces.push({
      html: figure(actor.name, x, floor - h, actor.w, actor.flip), origin: `${middle}px ${floor}px`, z: 5,
      poses: [...steps(enter, [{ y: h * 0.72 }, { y: h * 0.3 }, { y: -26 }, {}]),
        ...steps(bow, [{ r: 6, y: 8 }, { r: 13, y: 22 }]), ...steps(bow + 6 * STEP, [{ r: 6, y: 6 }, { r: -2 }, {}])],
    });
  });
  return pieces;
};

let measured = () => 0;
let type = { up: 1, down: 0.3, caps: 0.7 }; // the real measures of the typeface come from the browser

/** Photograph every distinct arrangement of a clip's paper. Returns [{ file, from, to }]. */
async function photograph(page, clip) {
  const scene = SCENES[clip.id] ? SCENES[clip.id](clip) : strip(plan.strips.find(s => s.clip === clip.id), clip.from);
  const length = clip.to - clip.from;
  const pieces = scene.map(piece => ({ ...piece, poses: piece.poses.filter(p => p.f < length).sort((a, b) => a.f - b.f) }));
  await page.evaluate(html => { document.body.innerHTML = html; },
    pieces.map((p, i) => `<div class="piece" id="p${i}" style="transform-origin:${p.origin || '50% 50%'};z-index:${p.z || 0}">${p.html}</div>`).join(''));
  await page.evaluate(() => Promise.all([...document.images].map(img => img.decode())));
  const moments = [...new Set(pieces.flatMap(p => p.poses.map(pose => Math.max(0, pose.f))))].sort((a, b) => a - b);
  const dir = path.join(WORK, 'paper', clip.id);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  const taken = [];
  for (const [n, f] of moments.entries()) {
    const now = pieces.map(p => p.poses.filter(pose => pose.f <= f).pop()).map(pose => (!pose || pose.hide ? null
      : { t: `translate(${pose.x || 0}px,${pose.y || 0}px) rotate(${pose.r || 0}deg) scale(${pose.s || 1})`, lift: pose.lift || 0 }));
    const to = (moments[n + 1] ?? length) - 1;
    if (now.every(pose => !pose)) continue;
    await page.evaluate(list => list.forEach((pose, i) => {
      const el = document.getElementById(`p${i}`);
      el.style.visibility = pose ? 'visible' : 'hidden';
      if (pose) { el.style.transform = pose.t; el.style.setProperty('--lift', pose.lift); }
    }), now);
    const file = path.join(dir, `${String(f).padStart(4, '0')}.png`);
    await page.screenshot({ path: file, omitBackground: true });
    // Chromium leaves the alpha out of a picture that covers the whole frame, and ffmpeg
    // starts its filters again when the format changes in the middle of a track
    if (fs.readFileSync(file)[25] !== 6) {
      await ffmpeg('-i', file, '-pix_fmt', 'rgba', `${file}.rgba.png`);
      fs.renameSync(`${file}.rgba.png`, file);
    }
    taken.push({ file, from: f, to });
  }
  return taken;
}

function playwright() {
  for (const name of ['playwright', process.env.PLAYWRIGHT, '/opt/node-tools/node_modules/playwright']) {
    try { if (name) return require(name); } catch { /* try the next place */ }
  }
  throw new Error('Playwright is needed to photograph the paper pieces.');
}

async function makePaper(clips) {
  // with hinting, some versions of Chromium round the width of every letter and the lines grow
  const browser = await playwright().chromium.launch({ args: ['--font-render-hinting=none'] });
  const page = await browser.newPage({ viewport: { width: WIDTH, height: HEIGHT } });
  await page.setContent(`<!doctype html><style>${STYLE()}</style><body></body>`);
  await page.evaluate(() => Promise.all([document.fonts.load('400 40px P'), document.fonts.load('700 40px P')]));
  const texts = [...plan.strips, plan.page].flatMap(s => [...s.line, ...(s.credit || []), ...(s.after || [])]);
  let widths;
  [widths, type] = await page.evaluate(list => {
    const c = document.createElement('canvas').getContext('2d');
    c.font = '400 100px P';
    const m = c.measureText('H');
    return [Object.fromEntries(list.map(t => [t, c.measureText(t).width / 100])),
      { up: m.fontBoundingBoxAscent / 100, down: m.fontBoundingBoxDescent / 100, caps: m.actualBoundingBoxAscent / 100 }];
  }, texts);
  measured = (text, px) => widths[text] * px;
  const poses = {};
  for (const clip of clips) poses[clip.id] = await photograph(page, clip);
  await browser.close();
  fs.mkdirSync(path.join(WORK, 'paper'), { recursive: true });
  for (const id of Object.keys(poses)) fs.writeFileSync(path.join(WORK, 'paper', `${id}.json`), JSON.stringify(poses[id]));
  return poses;
}

/* ---------------------------------------------------------------- picture */

const run = args => new Promise((resolve, reject) => {
  const child = spawn(args[0], args.slice(1), { stdio: ['ignore', 'inherit', 'inherit'] });
  child.on('error', reject);
  child.on('exit', (code, signal) => (code === 0 ? resolve() : reject(new Error(`${path.basename(args[0])} stopped (${signal || code})`))));
});
const ffmpeg = (...args) => run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', ...args]);

/** What libass drew for one clip, on black and on white: the coverage of the old caption. */
async function oldCaption(clip) {
  const timeline = JSON.parse(fs.readFileSync(path.join(HERE, 'editions/editorial-v3/timeline.json'), 'utf8'));
  let clock = 0;
  const segments = timeline.segments.map(segment => {
    const timelineStart = clock - (segment.transitionIn.type === 'cut' ? 0 : segment.transitionIn.duration);
    clock = timelineStart + segment.duration;
    return { ...segment, timelineStart };
  });
  const ass = path.join(WORK, 'old-captions.ass');
  fs.writeFileSync(ass, require('./editorial-captions.cjs')(segments, clock, timeline));
  const files = {};
  const fonts = path.join(HERE, 'assets/fonts');
  for (const color of ['black', 'white']) {
    files[color] = path.join(WORK, `old-${clip.id}-${color}.png`);
    await ffmpeg('-f', 'lavfi', '-i', `color=${color}:s=${WIDTH}x${HEIGHT}:r=${FPS}:d=0.0167,format=gbrp`,
      '-vf', `setpts=PTS+${(clip.from + 300) / FPS}/TB,ass=filename=${ass}:fontsdir=${fonts}`, '-frames:v', '1', files[color]);
  }
  // Every possible value next to the caption, sent through the same filter: this records what the
  // old gradient did to each of them, on every frame of its two fades and once in between.
  const [first, last] = [Math.floor(clip.clean.caption[0] * FPS), Math.ceil(clip.clean.caption[1] * FPS)];
  files.ramps = [];
  for (const [start, count] of [[first, 14], [first + 60, 1], [last - 13, 14]]) {
    const file = path.join(WORK, `old-${clip.id}-ramp-${start}.yuv`);
    await ffmpeg('-f', 'lavfi', '-i', `color=black:s=${WIDTH}x${HEIGHT}:r=${FPS},format=yuv420p,`
      + `geq=lum='clip(floor((X-900)/3),0,255)':cb='clip(X-450,0,255)':cr='clip(X-450,0,255)'`,
      '-vf', `setpts=N+${clip.from + start},ass=filename=${ass}:fontsdir=${fonts}`,
      '-frames:v', String(count), '-fps_mode', 'passthrough', '-f', 'rawvideo', '-pix_fmt', 'yuv420p', file);
    files.ramps.push({ start, count, file });
  }
  return files;
}

/** Clips without their own film in the repository are cleaned once and kept. */
async function cleaned(clip) {
  const script = path.join(HERE, 'clean-captions.py');
  const { id, from, to, clean } = clip; // what the cleaning depends on
  const key = crypto.createHash('sha1').update(fs.readFileSync(script)).update(JSON.stringify({ id, from, to, clean })).digest('hex').slice(0, 10);
  const plate = path.join(WORK, `${clip.id}-${key}.mkv`);
  if (fs.existsSync(plate)) return plate;
  console.log(`Taking the old caption out of ${clip.id}`);
  const part = plate.replace('.mkv', '.part.mkv');
  await run([process.env.PYTHON || 'python3', script, JSON.stringify({
    id: clip.id, frames: clip.to - clip.from, ...clip.clean, ...(await oldCaption(clip)), threads: WORKERS, out: part,
    films: [{ path: OLD, start: clip.from }, { path: OLDER, start: clip.from - 1800, from: clip.clean.olderFrom || 0 }],
  })]);
  fs.renameSync(part, plate);
  return plate;
}

/** Inputs and a filter that end in [film]: the clip's bare picture, frame for frame as in v3. */
async function picture(clip) {
  const from = (film, start) => ['-ss', (start / FPS).toFixed(6), '-i', film];
  const same = 'setpts=PTS-STARTPTS';
  if (clip.clean) {
    const trim = clip.trim ? `,crop=${clip.trim},scale=${WIDTH}:${HEIGHT}:flags=lanczos` : '';
    // where the caption was, black flickers between 16 and 17
    const black = clip.dark ? ",lutyuv=y='if(lte(val,17),16,val)'" : '';
    return { inputs: ['-i', await cleaned(clip)], filter: `[0:v]${same}${trim}${black}[film]` };
  }
  if (clip.id === 'one-means-wait') {
    // The site's film of the same walk (its frame numbers match the recording) is a
    // little softer than the reel, so it is used only where the old captions were.
    const walk = path.join(ROOT, 'src/assets/one-means-wait/walk.mp4');
    return {
      inputs: ['-i', OLD, '-i', walk],
      filter: '[1:v]split[w1][w2];'
        + `[w1]trim=start_frame=225:end_frame=441,setpts=N/30/TB[lift];[w2]trim=start_frame=786:end_frame=1050,setpts=N/30/TB[hall];`
        + '[lift][hall]concat=n=2:v=1:a=0,fps=60,crop=1920:470:0:0[top];'
        + `color=white:s=1920x470:r=60,format=gray,geq=lum='clip((470-Y)/90,0,1)*255',trim=end_frame=1,loop=-1:1[fade];`
        + `[top][fade]alphamerge[clean];[0:v]${same}[reel];[reel][clean]overlay=format=yuv420:shortest=0[film]`,
    };
  }
  if (clip.id === 'frankenstahl') {
    return { inputs: ['-ss', '13.5', '-i', path.join(ROOT, 'src/assets/frankenstahl/frankenstahl.mp4')], filter: `[0:v]${same},fps=60[film]` };
  }
  if (clip.id === 'ray') {
    return {
      inputs: ['-ss', '74', '-i', path.join(ROOT, 'old/public/assets/videos/ray-animation-h264.mp4')],
      filter: `[0:v]trim=duration=15.2,${same},fps=60,scale=${WIDTH}:${HEIGHT}:flags=lanczos,tpad=stop_mode=clone:stop_duration=4[film]`,
    };
  }
  // AudioQ: the window itself, trimmed like a cut-out, on its own field. The old
  // caption was beside the window, so nothing has to be repaired.
  const f = fieldOf('audioq').field.replace('#', '0x');
  const [x, y, edge] = [668, 150, 12];
  const mat = path.join(WORK, 'audioq-mat.png');
  return {
    inputs: [...from(OLD, clip.from), ...from(OLDER, clip.from - 1800), '-i', mat],
    mat: { file: mat, points: [[x - edge - 3, y - edge + 2], [x + 1200 + edge, y - edge - 4], [x + 1200 + edge + 4, y + 780 + edge - 1], [x - edge, y + 780 + edge + 4]] },
    filter: `[0:v]${same}[a];[1:v]${same}[b];[a][b]blend=all_mode=average,crop=1200:780:360:40[win];`
      + `color=${f}:s=${WIDTH}x${HEIGHT}:r=60,format=gbrp,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p[field];[2:v]scale=out_color_matrix=bt709:out_range=tv,format=yuva444p[mat];`
      + `[field][mat]overlay=format=yuv420[page];[page][win]overlay=${x}:${y}:shortest=1[film]`,
  };
}

/* ------------------------------------------------------------------- film */

async function mat(job) {
  const browser = await playwright().chromium.launch();
  const page = await browser.newPage({ viewport: { width: WIDTH, height: HEIGHT } });
  await page.setContent(`<style>${STYLE()}</style>${sheet(job.points, ink.paper)}`);
  await page.screenshot({ path: job.file, omitBackground: true });
  await browser.close();
}

async function render(clip, poses) {
  const base = await picture(clip);
  if (base.mat) await mat(base.mat);
  // one image per frame of film: the pose that lies on it, or nothing
  const track = path.join(WORK, 'track', clip.id);
  fs.rmSync(track, { recursive: true, force: true });
  fs.mkdirSync(track, { recursive: true });
  const nothing = path.join(WORK, 'nothing.png');
  if (!fs.existsSync(nothing)) await ffmpeg('-f', 'lavfi', '-i', `color=black@0:s=${WIDTH}x${HEIGHT},format=rgba`, '-frames:v', '1', nothing);
  for (let n = 0; n < clip.to - clip.from; n++) {
    const pose = poses.find(p => n >= p.from && n <= p.to);
    fs.symlinkSync(pose ? pose.file : nothing, path.join(track, `${String(n).padStart(5, '0')}.png`));
  }
  const inputs = [...base.inputs, '-framerate', String(FPS), '-start_number', '0', '-i', path.join(track, '%05d.png')];
  const count = base.inputs.filter(a => a === '-i').length;
  const graph = `${base.filter};[${count}:v]scale=out_color_matrix=bt709:out_range=tv,format=yuva444p[paper];`
    + `[film][paper]overlay=format=yuv420,setsar=1,format=yuv420p,`
    // newer versions of ffmpeg write the colours named here into the header, older ones those of the encoder below
    + `setparams=range=tv:color_primaries=bt709:color_trc=bt709:colorspace=bt709[out]`;
  const script = path.join(WORK, `${clip.id}.filter`);
  fs.writeFileSync(script, graph);
  const file = path.join(WORK, `${clip.id}.mp4`);
  const part = path.join(WORK, `${clip.id}.part.mp4`);
  await ffmpeg('-threads', '1', '-filter_threads', '1', '-filter_complex_threads', '1', ...inputs,
    '-filter_complex_script', script, '-map', '[out]', '-an', '-frames:v', String(clip.to - clip.from), '-r', String(FPS),
    '-c:v', 'libx264', '-profile:v', 'high', '-level', '4.2', '-refs', '4', '-preset', process.env.REEL_PRESET || 'slow', '-crf', CRF, '-threads', '1',
    '-maxrate', '12M', '-bufsize', '24M', '-g', '240', '-x264-params', 'aq-mode=3:aq-strength=0.9:open-gop=0:stitchable=1', '-pix_fmt', 'yuv420p',
    '-color_range', 'tv', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-video_track_timescale', '15360', part);
  fs.renameSync(part, file);
  console.log(`${clip.id}: ${clip.to - clip.from} frames, ${poses.length} poses, ${(fs.statSync(file).size / 1e6).toFixed(1)} MB`);
  return file;
}

/** A clip of the present film as it is, not encoded again. Every clip starts with a key frame
    and refers to nothing outside itself. ffmpeg looks for the key frame at or before a time given
    in microseconds, so the time is rounded up: rounded down it would find the one before. */
async function keep(clip) {
  const file = path.join(WORK, `${clip.id}.mp4`);
  await ffmpeg('-ss', (Math.ceil(clip.from * 1e6 / FPS) / 1e6).toFixed(6), '-i', OUT,
    '-map', '0:v', '-c', 'copy', '-frames:v', String(clip.to - clip.from), file);
}

const probe = (...args) => execFileSync('ffprobe', ['-v', 'error', ...args], { encoding: 'utf8' }).trim();
const audioSum = file => execFileSync('ffmpeg', ['-v', 'error', '-i', file, '-map', '0:a', '-c', 'copy', '-f', 'md5', '-'], { encoding: 'utf8' }).trim();

/** Pictures that flash up for one or two frames between two that match: always a fault. */
function flashes(file) {
  const area = 96 * 54;
  const film = execFileSync('ffmpeg', ['-v', 'error', '-i', file, '-an', '-vf', 'scale=96:54:flags=area,format=gray', '-f', 'rawvideo', '-'], { maxBuffer: 2 ** 28 });
  const apart = (a, b) => { // mean difference of two frames, 0 to 255
    let sum = 0;
    for (let i = 0; i < area; i++) sum += Math.abs(film[a * area + i] - film[b * area + i]);
    return sum / area;
  };
  const found = [];
  const frames = film.length / area;
  for (let f = 1; f < frames - 1; f++) {
    for (const long of [1, 2]) {
      if (f + long >= frames) continue;
      const change = apart(f - 1, f);
      if (change < 5) continue;
      if (apart(f - 1, f + long) < change / 4 && apart(f + long - 1, f + long) > 5) { found.push(f); f += long; break; }
    }
  }
  return found;
}

function check(film) {
  const frames = Number(probe('-count_packets', '-select_streams', 'v', '-show_entries', 'stream=nb_read_packets', '-of', 'csv=p=0', film));
  const [before, after] = [audioSum(OLD), audioSum(film)];
  const [a, b] = [OLD, film].map(f => probe('-show_entries', 'format=duration', '-of', 'csv=p=0', f));
  const mb = fs.statSync(film).size / 1e6;
  console.log(`${frames} frames, ${b} s (v3: ${a} s), ${mb.toFixed(1)} MB, audio ${before === after ? 'identical' : 'DIFFERENT'} (${after})`);
  const flicker = flashes(OLD); // the game's own light, not a fault
  const flash = flashes(film).filter(f => !flicker.includes(f));
  if (flash.length) throw new Error(`A picture flashes up for a moment at ${flash.map(f => `${(f / FPS).toFixed(2)} s (frame ${f})`).join(', ')}.`);
  if (frames !== FRAMES || before !== after || a !== b || mb > 80) throw new Error('The new edition does not match the old one.');
}

async function main() {
  const only = process.argv.find(a => a.startsWith('--only='))?.slice(7).split(',');
  const clips = CLIPS.filter(c => !only || only.includes(c.id));
  fs.mkdirSync(WORK, { recursive: true });
  if (process.argv.includes('--clean')) {
    for (const clip of clips) if (clip.clean) await cleaned(clip);
    return;
  }
  const poses = await makePaper(clips);
  if (process.argv.includes('--stills')) return;
  for (const clip of clips) if (clip.clean) await cleaned(clip);
  const queue = [...clips].sort((a, b) => (b.to - b.from) - (a.to - a.from));
  await Promise.all(Array.from({ length: Math.min(WORKERS, queue.length) }, async () => {
    while (queue.length) { const clip = queue.shift(); await render(clip, poses[clip.id]); }
  }));
  for (const clip of CLIPS) if (!clips.includes(clip)) await keep(clip);
  const files = CLIPS.map(clip => path.join(WORK, `${clip.id}.mp4`));
  // one header describes the whole stream, so all clips must come from the same kind of encoder
  const headers = files.map(file => probe('-select_streams', 'v', '-show_data_hash', 'md5', '-show_entries', 'stream=extradata_hash', '-of', 'csv=p=0', file));
  if (new Set(headers).size > 1) throw new Error('This x264 writes other headers than the one that made the present film. Render all clips.');
  const list = path.join(WORK, 'clips.txt');
  fs.writeFileSync(list, files.map(file => `file '${file}'`).join('\n'));
  const film = path.join(WORK, 'film.mp4');
  await ffmpeg('-f', 'concat', '-safe', '0', '-i', list, '-i', OLD, '-map', '0:v', '-map', '1:a', '-c', 'copy',
    '-map_metadata', '-1', '-metadata', 'title=Igor Szuniewicz, sound design and music, showreel 2026', '-movflags', '+faststart', film);
  check(film);
  fs.copyFileSync(film, OUT);
  // the poster is the opening card with everything on the table
  if (!clips.includes(CLIPS[0])) return;
  await ffmpeg('-ss', String(plan.opening.poster), '-i', OUT, '-frames:v', '1', '-vf', 'scale=in_color_matrix=bt709,format=bgra', '-c:v', 'libwebp', '-quality', '86', '-compression_level', '6', POSTER);
}

if (require.main === module) main().catch(error => { console.error(error.message); process.exit(1); });
module.exports = { CLIPS, plan, flashes };
