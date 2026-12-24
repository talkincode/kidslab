#!/usr/bin/env bash
# Reproducibly generate and encode KidsLab's 10-track diversified shared BGM library
# into assets/audio/bgm/*.ogg (Ogg Vorbis, ~96 kbps, loudness-normalized ~-17 LUFS).
set -euo pipefail

HERE="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(cd "$HERE/../.." && pwd)"
OUT="$ROOT/assets/audio/bgm"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

mkdir -p "$OUT"
python3 "$HERE/generate-library.py" --out-dir "$TMP" "$@"

for wav in "$TMP"/*.wav; do
  name="$(basename "$wav" .wav)"
  ffmpeg -v error -y -i "$wav"     -af "loudnorm=I=-17:TP=-2.0:LRA=7:linear=true"     -ar 44100 -ac 2     -c:a libvorbis -q:a 3     "$OUT/$name.ogg"
  size=$(stat -c%s "$OUT/$name.ogg" 2>/dev/null || stat -f%z "$OUT/$name.ogg")
  printf "encoded  %-18s -> assets/audio/bgm/%s.ogg (%d KB)
" "$name" "$name" "$((size / 1024))"
done

echo "done -> $OUT"
