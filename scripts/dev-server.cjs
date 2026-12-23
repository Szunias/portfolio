#!/usr/bin/env node
/* Live preview without a full build: every request assembles its page from
 * src/ again, so a reload shows the latest edit. Media is read in place.
 *   npm run dev            http://127.0.0.1:4200
 *   PORT=4300 npm run dev
 * The real build (npm run build) still validates everything before a deploy. */
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const PORT = Number(process.env.PORT || 4200);
const TYPES = {
  '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif', '.mp4': 'video/mp4', '.webm': 'video/webm', '.m4a': 'audio/mp4', '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav', '.woff2': 'font/woff2', '.pdf': 'application/pdf', '.ico': 'image/x-icon', '.vtt': 'text/vtt',
};

// Browsers ask for a page's stylesheet after the page, by which time another
// page may have been assembled, so the last few results stay available.
const staging = [];
function assemble(slug) {
  for (const id of Object.keys(require.cache)) if (id.startsWith(ROOT) && id !== __filename) delete require.cache[id];
  const { buildPage, stagingDir } = require('../build.cjs');
  staging.unshift(stagingDir);
  for (const old of staging.splice(12)) fs.rmSync(old, { recursive: true, force: true });
  const page = require('../site.config.cjs').pages.find(entry => entry.slug === slug);
  return page ? buildPage(page) : null;
}

function find(pathname) {
  for (const base of [...staging, path.join(ROOT, 'src'), ROOT]) {
    const file = path.join(base, pathname);
    if (file.startsWith(base + path.sep) && fs.existsSync(file) && fs.statSync(file).isFile()) return file;
  }
  return null;
}

const server = http.createServer((request, response) => {
  const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
  const slug = pathname === '/' ? 'index' : /^\/([a-z0-9-]+)\.html$/.exec(pathname)?.[1];
  if (slug) {
    try {
      const html = assemble(slug);
      response.writeHead(html ? 200 : 404, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
      response.end(html || 'No such page');
    } catch (error) {
      response.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
      response.end(String(error.stack || error));
    }
    return;
  }
  const file = /(^|\/)\./.test(pathname) ? null : find(pathname);
  if (!file) { response.writeHead(404); response.end(); return; }
  const { size } = fs.statSync(file);
  const range = /^bytes=(\d+)-(\d*)$/.exec(request.headers.range || '');
  const start = range ? Number(range[1]) : 0;
  const end = range && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
  response.writeHead(range ? 206 : 200, {
    'Content-Type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream',
    'Content-Length': end - start + 1, 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-store',
    ...(range ? { 'Content-Range': `bytes ${start}-${end}/${size}` } : {}),
  });
  fs.createReadStream(file, { start, end }).pipe(response);
});

function stop() {
  for (const name of fs.readdirSync(ROOT)) if (name.startsWith(`.dist-tmp-${process.pid}-`)) fs.rmSync(path.join(ROOT, name), { recursive: true, force: true });
  process.exit(0);
}
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
server.listen(PORT, '127.0.0.1', () => console.log(`Live preview: http://127.0.0.1:${PORT}`));
