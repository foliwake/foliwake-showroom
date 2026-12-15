#!/bin/sh
# Takes the outlines of the states again from Natural Earth 5.1.1 (public domain). You need this only for a new
# version of Natural Earth or another level of detail: the result, outlines/states.json, is in the repository.
#
#   sh pipeline/outlines.sh      (about 14 MB from the network; needs curl, unzip and Node.js)
set -eu
NAME=ne_10m_admin_1_states_provinces
URL="https://naciscdn.org/naturalearth/10m/cultural/$NAME.zip"
SHA256=efc59726337323058f9446210adc96673179cd344e053666ee3d28cb58ba2b05

here=$(cd "$(dirname "$0")" && pwd)
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT

curl -fL --proto '=https' --max-time 300 -o "$work/$NAME.zip" "$URL"
found=$(node -e 'const { createHash } = require("node:crypto"); const { readFileSync } = require("node:fs");
  console.log(createHash("sha256").update(readFileSync(process.argv[1])).digest("hex"))' "$work/$NAME.zip")
if [ "$found" != "$SHA256" ]; then
  echo "The file is not Natural Earth 5.1.1: sha256 $found. Look at it, then change SHA256 in this script." >&2
  exit 1
fi
unzip -q "$work/$NAME.zip" "$NAME.shp" "$NAME.dbf" -d "$work"
node "$here/outlines.mjs" "$work/$NAME"
node "$here/borders.mjs"
