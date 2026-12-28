// Follows every internal link of a running site from its home page and checks what each page loads.
// Usage, in the folder of the site: node tools/crawl.mjs <origin> [expected number of pages]
// Exit status 1: a broken address, a link to an unknown page, or another number of pages than expected.
//
// Files of the media catalog are linked by name (`asset:…`). Where `foliwake dev` cannot look the names up, as in CI,
// such a link has the address "#" and leads nowhere. It is accepted, and reported, when dev warns about that page and
// the page's Markdown has the link (media-links.mjs). Any other link with the address "#" is a problem.
import { unresolvedLinks } from './media-links.mjs';

const ADDRESS = /\s(?:href|src)="([^"#]+)/g;
const UNKNOWN_LINK = /class="ref-unknown" data-ref="([^"]+)"/g;
const LINK_TO_NOTHING = /<a [^>]*href="#"[^>]*>([^]*?)<\/a>/g;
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
let unresolved;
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

/** Only `foliwake dev` has diagnostics; a published site has no link that may lead nowhere. */
async function readUnresolved() {
  const response = await fetch(new URL('/_dev/diagnostics', start), { signal: AbortSignal.timeout(TIMEOUT_MS) });
  return unresolvedLinks(response.ok ? await response.text() : '');
}

/** Words as a reader sees them: "R&D" is `R&#x26;D` in the page. */
function decode(words) {
  return words
    .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCodePoint(parseInt(code, 16)))
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&(lt|gt|quot|apos);/g, (_, name) => ({ lt: '<', gt: '>', quot: '"', apos: "'" })[name])
    .replaceAll('&amp;', '&');
}

async function checkLinksToNothing(html, page) {
  const found = [...html.matchAll(LINK_TO_NOTHING)].map((match) => decode(match[1]));
  if (found.length === 0) return;
  unresolved ??= await readUnresolved();
  const expected = (unresolved.get(page.pathname) ?? []).map(decode);
  for (const words of found) {
    const index = expected.indexOf(words);
    if (index < 0) problems.push(`a link with the address "#" on ${page.pathname}: ${words}`);
    else expected.splice(index, 1);
  }
  const accepted = (unresolved.get(page.pathname) ?? []).length - expected.length;
  if (accepted > 0) notLookedUp.push(`${accepted} on ${page.pathname}`);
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
