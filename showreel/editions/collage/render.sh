#!/bin/sh
# Renders the whole reel on a Mac. Run it from an empty work folder outside Git.
# PYTHON needs numpy, opencv-python-headless and Pillow.
set -e
HERE=$(cd "$(dirname "$0")" && pwd); OUT="$HERE/../../output"; PYTHON=${PYTHON:-python3}; export HERE PYTHON
afconvert -f WAVE -d LEI16@48000 -c 2 "$OUT/igor-szuniewicz-showreel-2026-editorial-v3.mp4" body.wav
"$PYTHON" "$HERE/sound.py"
seq 0 9 | xargs -P 5 -I{} sh -c '"$PYTHON" "$HERE/body.py" part $(({}*865)) $(({}*865+865)) part{}.mov'
swiftc -O "$HERE/encode.swift" -o encode
./encode showreel.mp4 full.wav 4600000 part0.mov part1.mov part2.mov part3.mov part4.mov part5.mov part6.mov part7.mov part8.mov part9.mov
