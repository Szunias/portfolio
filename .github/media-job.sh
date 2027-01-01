# Print both CVs with the new length of the showreel and check the site
set -uo pipefail
failed=""
step() { echo; echo "=== $1"; shift; "$@" || { failed="$failed / $*"; echo "FAILED: $*"; }; }
export PORTFOLIO_BROWSER=chrome
step "CV" node scripts/build-cv.cjs
pdftoppm -r 110 -png Igor_Szuniewicz_CV.pdf "$REVIEW/cv"; pdftoppm -r 110 -png Igor_Szuniewicz_CV_plain.pdf "$REVIEW/cv-plain"
step "Build" npm run -s build
step "Tests" npm test
step "Browser check" node scripts/check-site.cjs
cp -r layout-results "$REVIEW/layout-results"
cat > "$REVIEW/film.cjs" <<'J'
const { chromium } = require('playwright');
const { createPreviewServer } = require(process.cwd() + '/scripts/serve-dist.cjs');
(async () => {
  const server = createPreviewServer(process.cwd() + '/dist').listen(0, '127.0.0.1');
  await new Promise(done => server.once('listening', done));
  const root = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({ channel: 'chrome', args: ['--autoplay-policy=no-user-gesture-required'] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(root); await page.screenshot({ path: process.env.REVIEW + '/home.png' });
  await page.click('a.play'); await page.waitForTimeout(3500); await page.screenshot({ path: process.env.REVIEW + '/home-film.png' });
  const out = await page.evaluate(async () => {
    const v = document.querySelector('video'), r = [v.currentSrc.split('/').pop(), v.duration, v.videoWidth, v.videoHeight];
    for (const t of [0.5, 15, 45, 80, 110, 128]) { v.currentTime = t; await new Promise(d => v.addEventListener('seeked', d, { once: true })); r.push(+v.currentTime.toFixed(1), v.error); }
    return r; });
  console.log(JSON.stringify(out));
  await page.goto(root + 'ray.html'); await page.click('a.tape'); await page.waitForTimeout(2000);
  console.log(JSON.stringify(await page.evaluate(() => performance.getEntriesByType('resource').map(e => e.name).filter(n => /m4a|mp3/.test(n)))));
  await page.screenshot({ path: process.env.REVIEW + '/ray.png' });
  await browser.close(); server.close();
  if (Math.abs(out[1] - 129.8) > .2) process.exit(1);
})().catch(e => { console.error(e); process.exit(1); });
J
step "Film and tape" node "$REVIEW/film.cjs"
echo; echo "Failed: ${failed:-nothing}"; [ -z "$failed" ]
