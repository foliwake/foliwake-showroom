// When the link checker accepts a data file that is not there, and when it does not.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const CRAWL = fileURLToPath(new URL('../tools/crawl.mjs', import.meta.url));
const POINTER = {
  schema: 'foliwake-pointer/1', sha256: 'a'.repeat(64), bytes: 31_000_000, type: 'application/vnd.foliwake.fwix',
};
const CONFIG = { sites: [{ sources: [{ id: 'chess', settings: { root: './content' } }] }] };

/** A folder of a site with these files in content/data/. */
function siteWith(files) {
  const folder = mkdtempSync(path.join(tmpdir(), 'crawl-'));
  mkdirSync(path.join(folder, 'content/data'), { recursive: true });
  writeFileSync(path.join(folder, 'foliwake.config.json'), JSON.stringify(CONFIG));
  for (const [name, text] of Object.entries(files)) writeFileSync(path.join(folder, 'content/data', name), text);
  return folder;
}

/** Serves one page that links `address`; every request for a .fwix file gets `status`. */
async function serve(address, status) {
  const requests = [];
  const server = createServer((request, response) => {
    const isPage = request.url === '/';
    if (!isPage) requests.push(request.method);
    response.writeHead(isPage ? 200 : status, { 'content-type': isPage ? 'text/html' : 'text/plain' });
    response.end(isPage ? `<a href="${address}">Data</a>` : '');
  });
  await new Promise((resolve) => { server.listen(0, '127.0.0.1', resolve); });
  return { server, requests, origin: `http://127.0.0.1:${server.address().port}` };
}

async function crawl({ files = {}, address = '/media/chess/data/a.fwix', status = 404 }) {
  const folder = siteWith(files);
  const { server, requests, origin } = await serve(address, status);
  const child = spawn(process.execPath, [CRAWL, origin, '1'], { cwd: folder });
  let output = '';
  for (const stream of [child.stdout, child.stderr]) stream.on('data', (text) => { output += text; });
  const exit = await new Promise((resolve) => { child.on('close', resolve); });
  server.close();
  rmSync(folder, { recursive: true });
  return { exit, output, requests };
}

test('a missing data file is accepted, and reported, when its pointer stands in its place', async () => {
  for (const address of ['/media/chess/data/a.fwix', '/media/data/a.fwix']) {
    const { exit, output } = await crawl({ files: { 'a.fwix.ptr': JSON.stringify(POINTER) }, address });
    assert.equal(exit, 0, output);
    assert.match(output, /Not checked: .* only its pointer content\/data\/a\.fwix\.ptr/);
  }
});

test('a missing data file is a problem without a valid pointer', async () => {
  const broken = JSON.stringify({ ...POINTER, sha256: 'short' });
  for (const files of [{}, { 'a.fwix.ptr': broken }, { 'a.fwix.ptr': '' }, { 'b.fwix.ptr': JSON.stringify(POINTER) }]) {
    const { exit, output } = await crawl({ files });
    assert.equal(exit, 1, output);
  }
});

test('a data file that is here but is not served is a problem', async () => {
  const { exit } = await crawl({ files: { 'a.fwix': 'data', 'a.fwix.ptr': JSON.stringify(POINTER) } });
  assert.equal(exit, 1);
});

test('a missing file of a published site is a problem, and so is any other answer than 404', async () => {
  const files = { 'a.fwix.ptr': JSON.stringify(POINTER) };
  assert.equal((await crawl({ files, address: `/media/${POINTER.sha256}.fwix` })).exit, 1);
  assert.equal((await crawl({ files, status: 503 })).exit, 1);
});

test('a data file that is served is asked for its headers only', async () => {
  const { exit, requests } = await crawl({ status: 200 });
  assert.equal(exit, 0);
  assert.deepEqual(requests, ['HEAD']);
});
