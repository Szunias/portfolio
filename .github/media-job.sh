# Check the joined state of the page and the showreel in every size
set -uo pipefail
failed=""
step() { echo; echo "=== $1"; shift; "$@" || { failed="$failed / $*"; echo "FAILED: $*"; }; }
export PORTFOLIO_BROWSER=chrome

step "Build" npm run -s build
mkdir -p "$REVIEW/pages"
du -sh dist
step "Tests" npm test
step "Browser check" node scripts/check-site.cjs
cp -r layout-results "$REVIEW/layout-results"

cat > "$REVIEW/photograph.cjs" <<'J'
const { chromium } = require('playwright');
const { createPreviewServer } = require(process.cwd() + '/scripts/serve-dist.cjs');
const sizes = [[1440, 900], [1920, 1080], [1366, 650], [1024, 768], [768, 1024], [844, 390], [390, 844], [320, 640]];
(async () => {
  const server = createPreviewServer(process.cwd() + '/dist').listen(0, '127.0.0.1');
  await new Promise(done => server.once('listening', done));
  const root = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({ channel: 'chrome' });
  const ready = page => page.evaluate(async () => {
    for (const image of document.images) { image.loading = 'eager'; image.decoding = 'sync'; }
    await Promise.all([...document.images].map(image => image.decode().catch(() => {})));
    await document.fonts.ready;
    for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight / 2) { scrollTo(0, y); await new Promise(done => setTimeout(done, 80)); }
    scrollTo(0, 0);
  });
  for (const [width, height] of sizes) {
    const page = await browser.newPage({ viewport: { width, height }, reducedMotion: 'reduce' });
    for (const slug of ['index', 'projects', 'one-means-wait']) {
      await page.goto(root + (slug === 'index' ? '' : slug + '.html'));
      await ready(page);
      await page.waitForTimeout(300);
      await page.screenshot({ path: `${process.env.REVIEW}/pages/${slug}-${width}x${height}.png`, fullPage: true });
      console.log(slug, width, height, 'windows', await page.evaluate(() => (document.documentElement.scrollHeight / innerHeight).toFixed(2)));
    }
    for (const view of ['sound', 'music', 'code']) {
      await page.goto('about:blank');
      await page.goto(`${root}projects.html#${view}`);
      await ready(page);
      await page.waitForTimeout(300);
      await page.screenshot({ path: `${process.env.REVIEW}/pages/view-${view}-${width}x${height}.jpg`, type: 'jpeg', quality: 75, fullPage: true });
    }
    await page.close();
  }
  // The new title in the showreel, played by the site itself.
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(root);
  const href = await page.evaluate(() => document.querySelector('a[data-film]').href);
  const film = await page.evaluate(async src => {
    const video = document.createElement('video');
    video.muted = true; video.src = src; document.body.append(video);
    await new Promise((done, fail) => { video.onloadedmetadata = done; video.onerror = () => fail(new Error('film error')); });
    await video.play();
    const out = { src, duration: video.duration, seen: [] };
    for (const at of [1, 5, 12, 15.5, 60, 148]) {
      video.currentTime = at;
      await new Promise(done => { video.onseeked = done; });
      await new Promise(done => setTimeout(done, 700));
      out.seen.push([at, +video.currentTime.toFixed(2), video.videoWidth, video.error && video.error.message]);
    }
    return out;
  }, href);
  console.log('showreel in Chrome', JSON.stringify(film));
  await browser.close();
  server.close();
})().catch(error => { console.error(error); process.exit(1); });
J
step "Pictures of the pages" node "$REVIEW/photograph.cjs"
pdfinfo Igor_Szuniewicz_CV.pdf | grep -E "Pages|Title"
pdfinfo Igor_Szuniewicz_CV_plain.pdf | grep -E "Pages|Title"
sha256sum showreel/output/igor-szuniewicz-showreel-2026-paper.mp4
echo "Old name in the build:"; grep -rlI -i tailwater dist || true
rm -rf layout-results
git status --short
[ -z "$failed" ] || { echo "Failed: $failed"; exit 1; }
