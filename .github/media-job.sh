# Try the panel of One Means Wait in the showreel
set -euo pipefail
cd "$GITHUB_WORKSPACE"
film=showreel/output/igor-szuniewicz-showreel-2026-paper.mp4
cp "$film" "$RUNNER_TEMP/before.mp4"
cp showreel/paper.json "$RUNNER_TEMP/plan.json"
ffmpeg -hide_banner -version | head -3
dpkg -l | grep -i x264 || true

# three arrangements: letter size, width of the panel, place of the valve
try() {
  node -e '
    const fs = require("node:fs");
    const plan = JSON.parse(fs.readFileSync(process.argv[1], "utf8"));
    const s = plan.strips.find(x => x.clip === "one-means-wait");
    const [size, width, w, x, y, r] = process.argv.slice(2).map(Number);
    s.size = size; if (width) s.width = width; Object.assign(s.figure, { w, x, y, r });
    fs.writeFileSync("showreel/paper.json", JSON.stringify(plan));
  ' "$RUNNER_TEMP/plan.json" "${@:2}"
  REEL_WORK="$RUNNER_TEMP/try-$1" node showreel/render-paper.cjs --only=one-means-wait --stills
  mkdir -p "$REVIEW/stills-$1"
  cp "$RUNNER_TEMP/try-$1"/paper/one-means-wait/0[2-9]*.png "$REVIEW/stills-$1/"
}
try a 124 0 190 716 -70 4
try b 124 800 190 716 -96 4
try c 114 0 190 672 -84 4
cp "$RUNNER_TEMP/plan.json" showreel/paper.json

# the whole way once, to see whether the other clips come through untouched
export REEL_WORK="$RUNNER_TEMP/reel"
time node showreel/render-paper.cjs --only=one-means-wait
for f in "$RUNNER_TEMP/before.mp4" "$film"; do
  ffprobe -v error -select_streams v -show_data_hash md5 -show_entries stream=extradata_hash,nb_frames,duration,start_time,time_base -of default=nk=0:nw=1 "$f"
  ffmpeg -v error -i "$f" -map 0:v -c copy -f framecrc - | grep -v '^#' > "$REVIEW/packets-$(basename "$(dirname "$f")").txt"
done
cp "$REEL_WORK/one-means-wait.mp4" "$REVIEW/clip.mp4"
cd "$REVIEW"
awk -F, '$3/256 >= 960' packets-output.txt > new.txt
awk -F, '$3/256 >= 960' "packets-$(basename "$RUNNER_TEMP").txt" > old.txt
wc -l new.txt old.txt
cmp new.txt old.txt && echo "packets of frames 960 to 8954: identical"
cd "$GITHUB_WORKSPACE"
git checkout -- showreel
git status --short
