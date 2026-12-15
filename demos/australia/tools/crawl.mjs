// Follows every internal link of a running site from its home page and checks what each page loads.
// Usage, in the folder of the site: node tools/crawl.mjs <origin> [expected number of pages]
// Exit status 1: a broken address, a link to an unknown page, or another number of pages than expected.
//
// A large data file (.fwix) is not in Git; its pointer (.fwix.ptr) is. Where `foliwake dev` runs without the file, as
// in CI, its address answers 404. That is accepted only when a valid pointer stands in its place, and it is reported.
// On a published site the address is a hash, which no pointer is named after: there a missing file is a problem.
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

const ADDRESS = /\s(?:href|src)="([^"#]+)/g;
const UNKNOWN_LINK = /class="ref-unknown" data-ref="([^"]+)"/g;
const DATA_FILE = /^\/media\/(.+\.fwix)$/;
const TIMEOUT_MS = 15_000;

const [origin, expected] = process.argv.slice(2);
if (!origin) {
  console.error('Usage: node tools/crawl.mjs <origin> [expected number of pages]');
  process.exit(2);
}

const start = new URL('/', origin);
const visited = new Set([start.href]);
const queue = [{ url: start, from: 'the start' }];
const problems = [];
const pointersOnly = [];
let pages = 0;

function enqueueLinks(html, page) {
  for (const [, address] of html.matchAll(ADDRESS)) {
    const url = new URL(address.replaceAll('&amp;', '&'), page);
    url.hash = '';
    if (url.origin !== start.origin || visited.has(url.href)) continue;
    visited.add(url.href);
    queue.push({ url, from: page.pathname });
  }
}

/** Where a data file of `foliwake dev` can be: below the folder of a source, with or without the source's name. */
function placesOf(file) {
  if (!existsSync('foliwake.config.json')) return [];
  const { sources } = JSON.parse(readFileSync('foliwake.config.json', 'utf8')).sites[0];
  return sources.flatMap(({ id, settings }) => {
    const inSource = file.startsWith(`${id}/`) ? [path.join(settings.root, file.slice(id.length + 1))] : [];
    return [...inSource, path.join(settings.root, file)];
  });
}

function isValidPointer(file) {
  try {
    const { schema, sha256, bytes, type } = JSON.parse(readFileSync(file, 'utf8'));
    return schema === 'foliwake-pointer/1' && /^[0-9a-f]{64}$/.test(sha256)
      && Number.isSafeInteger(bytes) && bytes > 0 && type === 'application/vnd.foliwake.fwix';
  } catch {
    return false;
  }
}

/** The pointer that stands in the place of a missing data file; undefined without one, or when the file is there. */
function pointerInPlaceOf(url) {
  const file = DATA_FILE.exec(decodeURIComponent(url.pathname))?.[1];
  return file && placesOf(file)
    .filter((place) => !existsSync(place))
    .map((place) => `${place}.ptr`)
    .find(isValidPointer);
}

async function visit({ url, from }) {
  // A large data file is not downloaded for this: its headers are enough.
  const method = DATA_FILE.test(url.pathname) ? 'HEAD' : 'GET';
  const response = await fetch(url, { method, signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!response.ok) {
    const pointer = response.status === 404 ? pointerInPlaceOf(url) : undefined;
    if (pointer) pointersOnly.push(pointer);
    else problems.push(`${response.status} ${url.pathname}, linked from ${from}`);
    return;
  }
  if (method === 'HEAD' || !response.headers.get('content-type')?.startsWith('text/html')) return;
  const body = await response.text();
  pages += 1;
  for (const [, link] of body.matchAll(UNKNOWN_LINK)) problems.push(`unknown link ${link} on ${url.pathname}`);
  enqueueLinks(body, url);
}

while (queue.length > 0) await visit(queue.shift());
if (expected && pages !== Number(expected)) problems.push(`${pages} pages found, ${expected} expected`);

for (const pointer of pointersOnly) console.log(`Not checked: the data file is not here, only its pointer ${pointer}`);
for (const problem of problems) console.error(problem);
console.log(`${start.origin}: ${pages} pages, ${visited.size} addresses, ${problems.length} problems`);
process.exit(problems.length > 0 ? 1 : 0);
