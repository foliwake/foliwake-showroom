// What the link checker accepts of files of the media catalog, and what it does not.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const CRAWL = fileURLToPath(new URL('../tools/crawl.mjs', import.meta.url));
const FILE = `/media/${'a'.repeat(64)}.fwix`;
const UNCHECKED = '<li>warning CONTENT_ASSET_UNCHECKED: this folder is not linked to a site</li>';

/** Serves one page that links `address`; a file gets `status`. Only `foliwake dev` has `diagnostics`. */
async function serve(address, status, diagnostics) {
  const requests = [];
  const answers = {
    '/': [200, `<a href="${address}">Data</a>`],
    '/_dev/diagnostics': [diagnostics ? 200 : 404, diagnostics],
  };
  const server = createServer((request, response) => {
    const [code, text] = answers[request.url] ?? [status, ''];
    if (!answers[request.url]) requests.push(request.method);
    response.writeHead(code, { 'content-type': answers[request.url] ? 'text/html' : 'text/plain' });
    response.end(text);
  });
  await new Promise((resolve) => { server.listen(0, '127.0.0.1', resolve); });
  return { server, requests, origin: `http://127.0.0.1:${server.address().port}` };
}

async function crawl({ address = FILE, status = 404, diagnostics = '' }) {
  const { server, requests, origin } = await serve(address, status, diagnostics);
  const child = spawn(process.execPath, [CRAWL, origin, '1']);
  let output = '';
  for (const stream of [child.stdout, child.stderr]) stream.on('data', (text) => { output += text; });
  const exit = await new Promise((resolve) => { child.on('close', resolve); });
  server.close();
  return { exit, output, requests };
}

test('a link that leads nowhere is accepted, and reported, when dev could not look the name up', async () => {
  const { exit, output } = await crawl({ address: '#', diagnostics: UNCHECKED });
  assert.equal(exit, 0, output);
  assert.match(output, /Not checked: links to files of the media catalog, 1 on \//);
});

test('a link that leads nowhere is a problem on a published site, and in dev for any other reason', async () => {
  for (const diagnostics of ['', 'No diagnostics: every page is OK.']) {
    const { exit, output } = await crawl({ address: '#', diagnostics });
    assert.equal(exit, 1, output);
    assert.match(output, /address "#": 1 on \//);
  }
});

test('any answer but the file is a problem, whatever dev says', async () => {
  for (const status of [403, 404, 502, 503]) {
    for (const diagnostics of ['', UNCHECKED]) {
      assert.equal((await crawl({ status, diagnostics })).exit, 1, `${status}`);
    }
  }
});

test('a data file that is served is asked for its headers only', async () => {
  const { exit, requests } = await crawl({ status: 200 });
  assert.equal(exit, 0);
  assert.deepEqual(requests, ['HEAD']);
});
