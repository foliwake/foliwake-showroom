// Previews the site, or publishes one section of a reviewed preview and nothing else.
//   node tools/publish.mjs preview              prints the preview's name, sr_…
//   node tools/publish.mjs publish <section> <sr_…>
// <section> is the name of a folder in demos/, or `home` for everything outside the demos.
// Needs FOLIWAKE_SERVER, FOLIWAKE_TOKEN and FOLIWAKE_SITE.
//
// Why not `foliwake preview` and `foliwake publish`: they send the repository's history, at most 512 KiB, and cannot
// select the pages of a Git source. The server's API can select folders (docs/contracts/pages-api.md in the engine).
import { readdirSync } from 'node:fs';

const { FOLIWAKE_SERVER: server, FOLIWAKE_TOKEN: token, FOLIWAKE_SITE: site } = process.env;
const WAIT_MS = 25_000;
const demos = readdirSync(new URL('../demos/', import.meta.url), { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name);

async function call(procedure, input, method = 'POST') {
  const url = new URL(`/api/rpc/${procedure}`, server);
  if (method === 'GET') url.searchParams.set('input', JSON.stringify(input));
  const response = await fetch(url, {
    method,
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: method === 'POST' ? JSON.stringify(input) : undefined,
  });
  const answer = await response.json();
  if (answer.error) throw new Error(`${procedure}: ${answer.error.message}`);
  return answer.result.data;
}

async function finished(operation) {
  let current = operation;
  while (['queued', 'running'].includes(current.state)) {
    current = await call('operations.wait', { site, id: operation.id, until: 'commit', timeoutMs: WAIT_MS }, 'GET');
  }
  if (current.state === 'succeeded') return current.result;
  throw new Error(`${current.state}: ${current.error?.message ?? 'no reason given'}`);
}

async function preview() {
  const status = await call('sites.status', { site }, 'GET');
  if (status.codeRollout.pending) throw new Error('New code waits in the preview. Release it first.');
  const expect = { preview: status.preview?.site_release ?? null };
  const result = await finished(await call('channels.preview', { site, pages: null, expect }));
  console.log(result.siteRelease);
}

function selectionOf(section) {
  if (section === 'home') return { folders: ['/'], excludeFolders: demos.map((demo) => `/${demo}`) };
  if (demos.includes(section)) return { folders: [`/${section}`] };
  throw new Error(`"${section}" is not home or a folder in demos/: ${demos.join(', ')}`);
}

async function publish(section, reviewed) {
  const input = { site, select: selectionOf(section), expect: { preview: reviewed } };
  const operation = await call('channels.publish', input);
  const result = await finished(operation);
  for (const page of operation.selected) console.log(page.path);
  console.log(`Published ${operation.selected.length} pages: live is ${result.siteRelease}`);
}

const [action, ...rest] = process.argv.slice(2);
const run = { preview, publish }[action];
if (!run || !server || !token || !site) {
  console.error('Usage: node tools/publish.mjs preview | publish <section> <sr_…>, with the three variables set');
  process.exit(2);
}
await run(...rest).catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
