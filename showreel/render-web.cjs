/* Encode the website picture from the clean edit and keep the mastered audio intact. */
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const edition = 'editorial-v3';
const build = `showreel/editions/${edition}/build`;
const { delivery: master, settings } = require(`./editions/${edition}/output/render-report.json`);
const delivery = `showreel/output/${path.basename(master.path)}`;
const { renderHero } = require('./render-hero.cjs');

function render(args) {
  execFileSync(process.env.FFMPEG_BIN || 'ffmpeg', [
    '-hide_banner', '-loglevel', 'error', '-y', ...args,
  ], { cwd: root, stdio: 'inherit' });
}

// Leave 2 MiB for container overhead and rate-control variance. Two passes let
// the moving glass and airlock borrow bits from the quieter, darker shots.
const kbps = Math.floor(78 * 1024 * 1024 * 8 / master.duration / 1000 - settings.deliveryAudioBitrateKbps);
const picture = [
  '-map', '0:v:0', '-vf', `ass=filename='${build}/captions.ass':fontsdir='showreel/assets/fonts'`,
  '-c:v', 'libx264', '-preset', 'medium', '-b:v', `${kbps}k`, '-threads', '12',
  '-pix_fmt', 'yuv420p', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709',
  '-passlogfile', `${build}/web`,
];
const source = ['-threads', '5', '-i', `${build}/timeline.mkv`];
render([...source, ...picture, '-pass', '1', '-an', '-f', 'null', '-']);
render([
  ...source, '-i', master.path, ...picture, '-pass', '2',
  '-map', '1:a:0', '-c:a', 'copy', '-movflags', '+faststart', delivery,
]);
if (fs.statSync(path.join(root, delivery)).size > 80 * 1024 * 1024) {
  throw new Error('Website delivery exceeds the 80 MiB per-file build budget.');
}

renderHero(root, path.join(root, 'src/assets'));
console.log('Rendered ' + delivery + ' and the silent homepage preview.');
