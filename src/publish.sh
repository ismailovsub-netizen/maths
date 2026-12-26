#!/bin/bash
# bash src/publish.sh <folder with id.mp4 and id.vtt> <kit folder>: puts the finished videos and the built app into ../pages (branch gh-pages), ready to commit and push
set -e
out=$(realpath "$1"); kit=$(realpath "$2"); cd "$(dirname "$0")/.."
git worktree list | grep -q /pages || git worktree add -B gh-pages ../pages origin/gh-pages
mkdir -p ../pages/v
for i in $(grep -oP '^\w+(?= \| .* \| .* \| )' src/lessons.txt); do f=$out/$i.mp4
  [ "$f" -nt "$kit/lessons/$i.js" ] || continue   # not rendered yet, or its script has changed since
  cp -u "$f" "$out/$i.vtt" ../pages/v/; [ ../pages/v/$i.jpg -nt "$f" ] || ffmpeg -v error -y -ss 6 -i "$f" -frames:v 1 -vf scale=540:-2 -q:v 5 ../pages/v/$i.jpg
done
for i in $(grep -oP '^\w+(?= \| .* \| .* \| )' src/lessons.txt); do [ -f ../pages/v/$i.mp4 ] && ffprobe -v error -show_entries format=duration -of csv=p=0 ../pages/v/$i.mp4 | awk -v i=$i -v f="$(stat -c%s ../pages/v/$i.mp4) $(git hash-object ../pages/v/$i.mp4 | cut -c1-8)" '{s=int($1+.5); printf "%s %d:%02d %s\n", i, s/60, s%60, f}' || true; done > src/videos.txt
python3 src/build.py ../pages
echo "$(wc -l < src/videos.txt) videos, $(du -sm ../pages/v | cut -f1) MB"
