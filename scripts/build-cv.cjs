'use strict';

// Prints the two one-page A4 CVs through Chromium:
//
//   src/cv/cv.html        Igor_Szuniewicz_CV.pdf        the designed CV
//   src/cv/cv-plain.html  Igor_Szuniewicz_CV_plain.pdf  one column, no pictures, for job portals
//
//   node scripts/build-cv.cjs                 replaces both public PDFs
//   node scripts/build-cv.cjs --out <folder>  writes candidates there instead
//
// Needs Playwright with its Chromium and pdftotext from Poppler. Not part of the
// website build, which only copies the committed PDFs. The public files are
// replaced only if both pass every check in problems(); a candidate is written
// even when it fails, so that the reason can be looked at.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { loadLetters, injectLettering } = require('./build/lettering.cjs');

const ROOT = path.resolve(__dirname, '..');
const NAME = 'Igor Szuniewicz';
const PRINT_DPI = 300;
const VERSIONS = [
  { source: 'src/cv/cv.html', output: 'Igor_Szuniewicz_CV.pdf', maxKB: 1500 },
  { source: 'src/cv/cv-plain.html', output: 'Igor_Szuniewicz_CV_plain.pdf', maxKB: 200 },
];

// The pages load from an address that exists only inside this browser, so the
// sources can use ordinary relative paths and the canvas may read the figures.
const ORIGIN = 'http://cv.localhost';
const TYPES = { '.html': 'text/html', '.webp': 'image/webp', '.woff2': 'font/woff2' };

async function serveRepository(context) {
  const letters = loadLetters();
  await context.route('**/*', (route) => {
    const url = new URL(route.request().url());
    const file = path.join(ROOT, decodeURIComponent(url.pathname));
    if (url.origin !== ORIGIN || !fs.existsSync(file)) return route.abort();
    const body = fs.readFileSync(file);
    const type = path.extname(file);
    return route.fulfill({
      contentType: TYPES[type] || 'application/octet-stream',
      body: type === '.html' ? injectLettering(body.toString('utf8'), letters) : body,
    });
  });
}

// Runs in the page. Chromium stores a picture at its full size however small it
// is printed, and turns a CSS shadow into a coarse bitmap. So every cut-out is
// redrawn at print resolution, together with its small hard-edged paper shadow.
async function prepareFigures(dpi) {
  for (const img of document.querySelectorAll('img[data-cut]')) {
    await img.decode();
    const box = img.getBoundingClientRect();
    const fit = Math.min(box.width / img.naturalWidth, box.height / img.naturalHeight);
    const scale = Math.min(1, (fit * dpi) / 96);
    const width = Math.round(img.naturalWidth * scale);
    const height = Math.round(img.naturalHeight * scale);
    const drop = (Number(img.dataset.cut) / 25.4) * 96 * (scale / fit);
    const layer = (paint) => {
      const canvas = document.createElement('canvas');
      canvas.width = width + Math.ceil(drop * 0.55); // room for the whole shadow
      canvas.height = height + Math.ceil(drop);
      const pen = canvas.getContext('2d');
      pen.imageSmoothingQuality = 'high';
      paint(pen);
      return canvas;
    };
    const figure = layer((pen) => pen.drawImage(img, 0, 0, width, height));
    const shadow = layer((pen) => {
      pen.drawImage(figure, 0, 0);
      pen.globalCompositeOperation = 'source-in';
      pen.fillStyle = 'rgb(22 17 19 / .3)';
      pen.fillRect(0, 0, width, height);
    });
    const page = layer((pen) => {
      pen.drawImage(shadow, drop * 0.55, drop);
      pen.drawImage(figure, 0, 0);
    });
    img.src = page.toDataURL('image/png');
    await img.decode();
  }
}

// Chromium writes the title and language but not the author. This replaces the
// document-information record in a standard incremental update: the new record,
// its place in the file and a second trailer go after the finished PDF.
function describe(pdf, info) {
  const text = pdf.toString('latin1');
  const trailer = text.slice(text.lastIndexOf('trailer'));
  const parts = /\/Size (\d+)\s*\/Root (\d+ 0 R)\s*\/Info (\d+) 0 R>>\s*startxref\s*(\d+)/.exec(trailer);
  if (!parts) throw new Error('Chromium changed how it ends a PDF; update describe()');
  const [, size, root, id, previous] = parts;
  const fields = Object.entries(info).map(([key, value]) => `/${key} <FEFF${Buffer.from(value, 'utf16le').swap16().toString('hex')}>`);
  const now = `(D:${new Date().toISOString().replace(/\D/g, '').slice(0, 14)}Z)`;
  const record = `\n${id} 0 obj\n<<${fields.join('\n')}\n/CreationDate ${now}\n/ModDate ${now}>>\nendobj\n`;
  const table = `xref\n0 1\n0000000000 65535 f \n${id} 1\n${String(pdf.length + 1).padStart(10, '0')} 00000 n \n`;
  const end = `trailer\n<</Size ${size}\n/Root ${root}\n/Info ${id} 0 R\n/Prev ${previous}>>\nstartxref\n${pdf.length + record.length}\n%%EOF\n`;
  return Buffer.concat([pdf, Buffer.from(record + table + end, 'latin1')]);
}

function readBack(pdf) {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'cv-'));
  const file = path.join(folder, 'cv.pdf');
  const run = (tool, ...args) => {
    try {
      return execFileSync(tool, args, { encoding: 'utf8' });
    } catch (error) {
      if (error.code === 'ENOENT') throw new Error(`${tool} is missing. Install Poppler (brew install poppler, apt install poppler-utils)`);
      throw error;
    }
  };
  try {
    fs.writeFileSync(file, pdf);
    return {
      info: run('pdfinfo', file),
      fonts: run('pdffonts', file).trim().split('\n').slice(2),
      // The two orders a reader or a job portal is likely to use.
      texts: [run('pdftotext', '-enc', 'UTF-8', file, '-'), run('pdftotext', '-raw', '-enc', 'UTF-8', file, '-')],
    };
  } finally {
    fs.rmSync(folder, { recursive: true, force: true });
  }
}

function problems(pdf, version) {
  const { info, fonts, texts } = readBack(pdf);
  const field = (name) => (new RegExp(`^${name}:\\s*(.*)$`, 'm').exec(info) || [])[1] || '';
  const found = [];
  if (field('Pages') !== '1') found.push(`has ${field('Pages')} pages instead of one`);
  if (!/A4/.test(field('Page size'))) found.push(`is ${field('Page size')}, not A4`);
  if (field('Tagged') !== 'yes') found.push('is not tagged for screen readers');
  if (!field('Title').includes(NAME) || field('Author') !== NAME) found.push('lacks its title or author');
  if (!/\/Lang\s*\(en/.test(pdf.toString('latin1'))) found.push('does not state its language');
  if (!fonts.length || fonts.some((line) => !/\syes\s+(yes|no)\s+(yes|no)\s+\d+\s+\d+\s*$/.test(line))) found.push('has a font that is not embedded');
  if (fonts.some((line) => !/^\S+\+PoltawskiNowy-/.test(line))) found.push('falls back to another font for some letters; see pdffonts');
  if (!texts.every((text) => text.trimStart().startsWith(NAME))) found.push(`does not start with "${NAME}" when its text is copied`);
  const flat = (text) => text.trim().split(/\s+/).join(' ');
  if (flat(texts[1]) !== flat(version.text)) found.push('loses spaces or changes order when its text is copied; compare pdftotext -raw with the HTML');
  for (const entry of version.entries.map(flat)) {
    if (!flat(texts[0]).includes(entry)) found.push(`mixes this entry with its neighbour when its text is read by position: ${entry.slice(0, 60)}`);
  }
  if (pdf.length > version.maxKB * 1024) found.push(`is ${Math.round(pdf.length / 1024)} KB, over ${version.maxKB}`);
  return found;
}

async function print(context, version) {
  const page = await context.newPage();
  const missing = [];
  page.on('requestfailed', (request) => missing.push(request.url().replace(ORIGIN, '')));
  await page.goto(`${ORIGIN}/${version.source}`, { waitUntil: 'load' });
  await page.emulateMedia({ media: 'print' });
  await page.evaluate(() => document.fonts.ready.then(() => true));
  await page.evaluate(prepareFigures, PRINT_DPI);
  if (missing.length) throw new Error(`${version.source} cannot load ${missing.join(', ')}`);
  const meta = await page.evaluate(() => ({
    Title: document.title,
    Author: document.querySelector('meta[name=author]').content,
    Subject: document.querySelector('meta[name=description]').content,
  }));
  const written = await page.evaluate(() => ({
    text: document.body.textContent,
    entries: [...document.querySelectorAll('article')].map((entry) => entry.textContent),
  }));
  const pdf = await page.pdf({ preferCSSPageSize: true, printBackground: true, tagged: true });
  await page.close();
  return { ...written, pdf: describe(pdf, meta) };
}

async function main() {
  const { values } = require('node:util').parseArgs({ options: { out: { type: 'string' } } });
  const folder = values.out ? path.resolve(values.out) : ROOT;
  const { chromium } = require('playwright');
  // Chromium on Linux rounds the width of every letter unless hinting is off, and
  // the full page then grows by several lines.
  const browser = await chromium.launch({ args: ['--font-render-hinting=none'] });
  const files = [];
  try {
    const context = await browser.newContext();
    await serveRepository(context);
    for (const version of VERSIONS) files.push({ ...version, ...await print(context, version) });
  } finally {
    await browser.close();
  }
  const failed = files.flatMap((file) => problems(file.pdf, file).map((problem) => `${file.output} ${problem}`));
  if (failed.length && !values.out) throw new Error(`Nothing written.\n${failed.join('\n')}`);
  fs.mkdirSync(folder, { recursive: true });
  for (const { output, pdf } of files) {
    fs.writeFileSync(path.join(folder, output), pdf);
    console.log(`${path.relative(process.cwd(), path.join(folder, output))}: ${Math.round(pdf.length / 1024)} KB`);
  }
  if (failed.length) throw new Error(failed.join('\n'));
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
