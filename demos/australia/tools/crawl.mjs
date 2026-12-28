// Follows every internal link of a running site from its home page and checks what each page loads.
// Usage, in the folder of the site: node tools/crawl.mjs <origin> [expected number of pages]
// Exit status 1: a broken address, a link to an unknown page, or another number of pages than expected.
//
// Files of the media catalog are linked by name (`asset:…`). Where `foliwake dev` cannot look the names up, as in CI,
// such a link has the address "#" and leads nowhere. That is accepted only when dev itself says so, and it is
// reported. On a published site an address "#" is a problem.
const ADDRESS = /\s(?:href|src)="([^"#]+)/g;
const UNKNOWN_LINK = /class="ref-unknown" data-ref="([^"]+)"/g;
const LINK_TO_NOTHING = /<a [^>]*href="#"/g;
const NOT_LOOKED_UP = 'CONTENT_ASSET_UNCHECKED'; // in the diagnostics of `foliwake dev`
const DATA_FILE = /^\/media\/.+\.fwix$/;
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
const notLookedUp = [];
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

/** Whether this is `foliwake dev`, and it could not look up the names of the media catalog. */
async function saysNotLookedUp() {
  const response = await fetch(new URL('/_dev/diagnostics', start), { signal: AbortSignal.timeout(TIMEOUT_MS) });
  return response.ok && (await response.text()).includes(NOT_LOOKED_UP);
}

async function checkLinksToNothing(html, page) {
  const count = [...html.matchAll(LINK_TO_NOTHING)].length;
  if (count === 0) return;
  const where = `${count} on ${page.pathname}`;
  if (await saysNotLookedUp()) notLookedUp.push(where);
  else problems.push(`links with the address "#": ${where}`);
}

async function visit({ url, from }) {
  // A large data file is not downloaded for this: its headers are enough.
  const method = DATA_FILE.test(url.pathname) ? 'HEAD' : 'GET';
  const response = await fetch(url, { method, signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!response.ok) {
    problems.push(`${response.status} ${url.pathname}, linked from ${from}`);
    return;
  }
  if (method === 'HEAD' || !response.headers.get('content-type')?.startsWith('text/html')) return;
  const body = await response.text();
  pages += 1;
  for (const [, link] of body.matchAll(UNKNOWN_LINK)) problems.push(`unknown link ${link} on ${url.pathname}`);
  await checkLinksToNothing(body, url);
  enqueueLinks(body, url);
}

while (queue.length > 0) await visit(queue.shift());
if (expected && pages !== Number(expected)) problems.push(`${pages} pages found, ${expected} expected`);

for (const where of notLookedUp) console.log(`Not checked: links to files of the media catalog, ${where}`);
for (const problem of problems) console.error(problem);
console.log(`${start.origin}: ${pages} pages, ${visited.size} addresses, ${problems.length} problems`);
process.exit(problems.length > 0 ? 1 : 0);
