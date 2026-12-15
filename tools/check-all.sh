#!/bin/sh
# Runs every check on the showroom and on every demo as a site of its own.
# FOLIWAKE names the command to use (default: foliwake), PORT a free port (default: 3000).
# LINKS=no leaves out what needs a running site, and with it Docker.
set -eu
foliwake=${FOLIWAKE:-foliwake}
port=${PORT:-3000}

follow_links() {
  "$foliwake" dev --port "$port" > /dev/null 2>&1 &
  server=$!
  for _ in $(seq 60); do
    curl -sf -o /dev/null "http://127.0.0.1:$port/" && break
    sleep 1
  done
  status=0
  node tools/crawl.mjs "http://127.0.0.1:$port" "$(node -p 'require("./package.json").pages')" || status=1
  kill "$server"
  wait "$server" || true
  return "$status"
}

check_site() {
  echo "== $1"
  (
    cd "$1"
    [ ! -f package-lock.json ] || npm ci --silent
    npm run --silent check
    npm test --silent
    [ "${LINKS:-yes}" = no ] || follow_links
  )
}

node tools/copies.mjs --check
check_site .
for demo in demos/*/; do check_site "$demo"; done
