/* Encode the website picture from the clean edit and keep the mastered audio intact. */
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const edition = 'editorial-v3';
const build = `showreel/editions/${edition}/build`;
const { delivery: master, settings, resolvedTimeline } = require(`./editions/${edition}/output/render-report.json`);
const delivery = `showreel/output/${path.basename(master.path)}`;
const preview = 'src/assets/showreel-preview-hero.mp4';
const poster = 'src/assets/showreel-preview-hero.webp';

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

// Seconds into each shot, before credits. Use the same first frame as the poster.
const offsets = {
  'dsa-glass': 1.35, 'dsa-airlock': 4.5, frankenstahl: 7,
  'shadow-sequence': 5, 'not-today-sequence': 3, 'pause-full-chase': 11,
  transientica: 2, audioq: 2, 'akantilado-sequence': 2, ray: 3,
};
const heroCuts = resolvedTimeline.filter(shot => shot.id in offsets).map(shot => {
  const start = Math.round((shot.timelineStart + offsets[shot.id]) * settings.fps);
  return `between(n,${start},${start + Math.round(1.8 * settings.fps) - 1})`;
}).join('+');
render([
  ...source, '-map', '0:v:0', '-an',
  '-vf', `select='${heroCuts}',setpts=N/FRAME_RATE/TB,fps=24,scale=854:480:flags=lanczos,setsar=1`,
  '-c:v', 'libx264', '-preset', 'slow', '-crf', '31',
  '-pix_fmt', 'yuv420p', '-movflags', '+faststart', preview,
]);
render([
  '-i', preview, '-frames:v', '1', '-vf', 'scale=960:540:flags=lanczos',
  '-c:v', 'libwebp', '-quality', '80', poster,
]);
console.log(`Rendered ${delivery}, ${preview} and ${poster}`);
