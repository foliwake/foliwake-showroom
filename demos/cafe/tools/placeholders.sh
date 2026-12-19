#!/bin/sh
# Writes a grey picture that says "Photo to come" for each photo of photos.json, until the photos themselves are here.
# Needs node and magick (ImageMagick 7). It downloads nothing.
set -eu

folder=content/images/placeholders
mkdir -p "$folder"

node -e '
  const { photos } = JSON.parse(require("node:fs").readFileSync("photos.json", "utf8"));
  for (const photo of photos) console.log(photo.file, photo.width, photo.height);
' | while read -r file width height; do
  magick -size "${width}x${height}" xc:"#e2ddd2" -fill "#55534c" -gravity northeast -pointsize 36 \
    -annotate +36+30 "Photo to come: ${file%.png}" -strip -colors 8 -define png:compression-level=9 "$folder/$file"
done
