# Draw the link pictures and both CVs with the new name, second try
set -uo pipefail
failed=""
step() { echo; echo "=== $1"; shift; "$@" || { failed="$failed / $*"; echo "FAILED: $*"; }; }
export PORTFOLIO_BROWSER=chrome

step "Build" npm run -s build
step "Link pictures" env -u PORTFOLIO_BROWSER node scripts/make-og.cjs one-means-wait projects index
mkdir -p "$REVIEW/cv" "$REVIEW/og" "$REVIEW/pages"
step "CV, to look at" env -u PORTFOLIO_BROWSER node scripts/build-cv.cjs --out "$REVIEW/cv"
for f in "$REVIEW"/cv/*.pdf; do pdftotext -raw "$f" "$f.txt"; done
step "CV" env -u PORTFOLIO_BROWSER node scripts/build-cv.cjs
cp src/assets/og/{one-means-wait,projects,index}.jpg "$REVIEW/og/"
step "Build with the new files" npm run -s build
step "Tests" npm test
step "Browser check" node scripts/check-site.cjs index projects one-means-wait xrlabs
cp -r layout-results "$REVIEW/layout-results"

cat > "$REVIEW/photograph.cjs" <<'J'
const { chromium } = require('playwright');
const { createPreviewServer } = require(process.cwd() + '/scripts/serve-dist.cjs');
const sizes = [[1440, 900], [1920, 1080], [1366, 650], [1024, 768], [768, 1024], [844, 390], [390, 844], [320, 640]];
(async () => {
  const server = createPreviewServer(process.cwd() + '/dist').listen(0, '127.0.0.1');
  await new Promise(done => server.once('listening', done));
  const browser = await chromium.launch({ channel: 'chrome' });
  for (const [width, height] of sizes) {
    const page = await browser.newPage({ viewport: { width, height }, reducedMotion: 'reduce' });
    for (const slug of ['index', 'projects', 'one-means-wait', 'xrlabs']) {
      await page.goto(`http://127.0.0.1:${server.address().port}/${slug === 'index' ? '' : slug + '.html'}`);
      await page.evaluate(async () => {
        document.querySelectorAll('img[loading="lazy"]').forEach(image => { image.loading = 'eager'; });
        await Promise.all([...document.images].map(image => image.decode().catch(() => {})));
        await document.fonts.ready;
      });
      await page.waitForTimeout(300);
      await page.screenshot({ path: `${process.env.REVIEW}/pages/${slug}-${width}x${height}.jpg`, type: 'jpeg', quality: 80, fullPage: true });
    }
    await page.close();
  }
  await browser.close();
  server.close();
})();
J
step "Pictures of the pages" node "$REVIEW/photograph.cjs"
git status --short
[ -z "$failed" ] || { echo "Failed: $failed"; exit 1; }
