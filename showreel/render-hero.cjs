/* The home page loop uses only the clean HD files in the repository. */
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

function renderHero(root, output) {
  const prologue = 'src/assets/dark-side-approaching/prologue.mp4';
  const montage = 'src/assets/hero-motion.mp4';
  const shots = [
    [prologue, 8.04],
    [prologue, 40.85],
    ['src/assets/frankenstahl/frankenstahl.mp4', 20.5],
    [montage, 5.3],  // Shadow Frames
    [montage, 9.85], // Akantilado
    [montage, 1.15], // Ray
  ];
  const loop = path.join(output, 'showreel-preview-hero.mp4');
  const poster = path.join(output, 'showreel-preview-hero.webp');
  const scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'portfolio-hero-'));
  const run = args => execFileSync(process.env.FFMPEG_BIN || 'ffmpeg',
    ['-hide_banner', '-loglevel', 'error', '-y', ...args], { cwd: root, stdio: 'inherit' });
  const inputs = shots.flatMap(([file, time]) => ['-threads', '2', '-ss', String(time), '-t', '2', '-i', file]);
  const cuts = shots.map((_, i) => '[' + i + ':v]fps=24,setsar=1,setpts=PTS-STARTPTS[v' + i + ']');
  const concat = shots.map((_, i) => '[v' + i + ']').join('') + 'concat=n=' + shots.length + ':v=1:a=0[loop]';
  const picture = [
    ...inputs, '-filter_complex', [...cuts, concat].join(';'), '-map', '[loop]', '-an', '-r', '24', '-fps_mode', 'cfr',
    '-c:v', 'libx264', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-threads', '8',
    '-b:v', '2900k', '-g', '48', '-passlogfile', path.join(scratch, 'pass'),
    '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709',
  ];
  try {
    run([...picture, '-pass', '1', '-f', 'null', '-']);
    run([...picture, '-pass', '2', '-movflags', '+faststart', loop]);
    run(['-ss', String(shots[0][1]), '-i', prologue, '-frames:v', '1', '-c:v', 'libwebp', '-quality', '90', poster]);
  } finally {
    fs.rmSync(scratch, { recursive: true, force: true });
  }
}

if (require.main === module) {
  renderHero(path.resolve(__dirname, '..'), path.resolve(__dirname, '../src/assets'));
}
module.exports = { renderHero };
