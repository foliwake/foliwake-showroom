#!/bin/sh
# Pages take raster pictures only, so the drawn map is written out as a PNG, twice as wide as it is shown.
# 64 colours keep the file small. Needs rsvg-convert (librsvg) and magick (ImageMagick 7).
set -eu

for drawing in drawings/*.svg; do
  name=$(basename "$drawing" .svg)
  rsvg-convert --width 1600 "$drawing" | magick png:- -strip -colors 64 -define png:compression-level=9 \
    "content/images/$name.png"
done
