#!/bin/bash
# Pack rendered motif PNGs (from motifs.py) into optimized webp files in site/m/: <fam>-s (160px), <fam>-icon (320px), <fam>-hero (1100px wide).
# Usage: tools/art3d/pack.sh PNG_DIR
set -e
SRC="${1:?png dir}"; DST="$(cd "$(dirname "$0")/../.." && pwd)/site/m"; mkdir -p "$DST"
for f in "$SRC"/*-icon.png; do b=$(basename "$f" -icon.png)
  [ -f "$SRC/$b-hero.png" ] || continue
  cwebp -quiet -q 82 -alpha_q 90 -m 5 -resize 160 0 "$f" -o "$DST/$b-s.webp"
  cwebp -quiet -q 84 -alpha_q 90 -m 5 -resize 320 0 "$f" -o "$DST/$b-icon.webp"
  cwebp -quiet -q 80 -alpha_q 85 -m 5 -resize 1100 0 "$SRC/$b-hero.png" -o "$DST/$b-hero.webp"
done
du -sh "$DST"; ls "$DST" | wc -l
