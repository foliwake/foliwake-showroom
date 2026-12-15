#!/bin/sh
# Pages take raster pictures only, so each drawing is written out twice: for its recipe and for the shelf.
# 64 colours keep the files small: a server takes code without a repository address only up to 512 KiB of history.
# Needs rsvg-convert (librsvg) and magick (ImageMagick 7).
set -eu

write_png() {
  rsvg-convert --width "$1" "$2" | magick png:- -strip -colors 64 -define png:compression-level=9 "$3"
}

for drawing in drawings/*.svg; do
  name=$(basename "$drawing" .svg)
  write_png 720 "$drawing" "content/images/$name.png"
  write_png 216 "$drawing" "content/images/small/$name.png"
done
