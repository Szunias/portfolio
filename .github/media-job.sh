# Render the opening of the showreel with the lines exactly as in the present film
set -euo pipefail
cd "$GITHUB_WORKSPACE"
film=showreel/output/igor-szuniewicz-showreel-2026-paper.mp4
before="$RUNNER_TEMP/before.mp4"
cp "$film" "$before"
sha256sum "$before"
export REEL_WORK="$RUNNER_TEMP/reel"
time node showreel/render-paper.cjs --only=one-means-wait || touch "$REVIEW/FAILED"
cp "$REEL_WORK/one-means-wait.mp4" "$REVIEW/clip.mp4"
if [ -e "$REVIEW/FAILED" ]; then
  ffprobe -v error -show_streams -show_data "$REEL_WORK/one-means-wait.mp4"
  ffprobe -v error -select_streams v -show_streams -show_data "$before"
  exit 1
fi
cp "$film" "$REVIEW/film.mp4"
cp showreel/output/paper-poster.webp "$REVIEW/poster.webp"
sha256sum "$film"
for f in "$before" "$film"; do
  name=$([ "$f" = "$before" ] && echo old || echo new)
  ffprobe -v error -select_streams v -show_data_hash md5 -show_entries stream=extradata_hash,nb_frames,duration,start_time,time_base -of default=nk=0:nw=1 "$f"
  ffmpeg -v error -i "$f" -map 0:v -c copy -f framecrc - | grep -v '^#' > "$REVIEW/packets-$name.txt"
  ffmpeg -v error -i "$f" -map 0:v -f framemd5 - | grep -v '^#' > "$REVIEW/frames-$name.txt" &
done
wait
cd "$REVIEW"
wc -l frames-old.txt frames-new.txt
cmp <(tail -n +961 frames-old.txt) <(tail -n +961 frames-new.txt) && echo "decoded frames 960 to 8954: identical"
cmp <(tail -n +961 packets-old.txt) <(tail -n +961 packets-new.txt) && echo "packets of clips 2 to 9: identical"
# the finished film is looked at first and committed later
cd "$GITHUB_WORKSPACE"
git checkout -- showreel
git status --short
