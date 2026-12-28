// What the link checker accepts of files of the media catalog, and what it does not.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const CRAWL = fileURLToPath(new URL('../tools/crawl.mjs', import.meta.url));
const TIMEOUT_MS = 20_000;
const FILE = `/media/${'a'.repeat(64)}.fwix`;
const ONE = '[Data](asset:chess/data)\n';
const PICTURE = '![A board](asset:screenshots/chess)\n';
const nothing = (words) => `<a href="#">${words}</a>`;
const warningAt = (where) => `<li class="warning">
  <div><code class="where">${where}:15:1</code> <strong>warning</strong> <code>CONTENT_ASSET_UNCHECKED</code></div>
</li>`;

const source = (id, mappings) => ({ id, settings: { root: `./${id}` }, mappings });
const RULES = [{ match: 'index.md', ignore: true }, { match: 'showroom.md', path: '/chess' },
  { match: '{page}.md', path: '/chess/{page}' }];
const ONE_SOURCE = [source('content', [{ match: 'index.md', path: '/' }, { match: '{page}.md', path: '/{page}' }])];
const SEVERAL = [source('home'), source('chess', RULES)];

/** A folder of a site: its sources, and its Markdown files with their text. */
function siteWith(sources, files) {
  const folder = mkdtempSync(path.join(tmpdir(), 'crawl-'));
  writeFileSync(path.join(folder, 'foliwake.config.json'), JSON.stringify({ sites: [{ sources }] }));
  for (const [file, text] of Object.entries(files)) {
    mkdirSync(path.dirname(path.join(folder, file)), { recursive: true });
    writeFileSync(path.join(folder, file), text);
  }
  return folder;
}

/** Serves these pages; any other address gets `status`. Only `foliwake dev` has `diagnostics`. */
async function serve(pages, status, diagnostics) {
  const requests = [];
  const answers = { ...pages, ...(diagnostics && { '/_dev/diagnostics': diagnostics }) };
  const server = createServer((request, response) => {
    const text = answers[request.url];
    const isPage = text !== undefined;
    if (!isPage) requests.push(`${request.method} ${request.url}`);
    response.writeHead(isPage ? 200 : status, { 'content-type': isPage ? 'text/html' : 'text/plain' });
    response.end(text);
  });
  await new Promise((resolve) => { server.listen(0, '127.0.0.1', resolve); });
  return { server, requests, origin: `http://127.0.0.1:${server.address().port}` };
}

async function crawl({ pages, status = 404, diagnostics = '', sources = ONE_SOURCE, files = {} }) {
  const folder = siteWith(sources, files);
  const { server, requests, origin } = await serve(pages, status, diagnostics);
  const args = [CRAWL, origin, String(Object.keys(pages).length)];
  const child = spawn(process.execPath, args, { cwd: folder, timeout: TIMEOUT_MS });
  let output = '';
  for (const stream of [child.stdout, child.stderr]) stream.on('data', (text) => { output += text; });
  const exit = await new Promise((resolve) => { child.on('close', resolve); });
  server.close();
  rmSync(folder, { recursive: true });
  return { exit, output, requests };
}

test('a link that dev could not look up is accepted on its page, and reported', async () => {
  const { exit, output } = await crawl({
    pages: { '/': nothing('Data') }, diagnostics: warningAt('content/index.md'), files: { 'content/index.md': ONE },
  });
  assert.equal(exit, 0, output);
  assert.match(output, /Not checked: links to files of the media catalog, 1 on \/\n/);
});

/** The showroom: a home page and the page of a demo, from folders that dev puts together. */
const showroom = ({ home = '', chess = nothing('Data'), homeText = '', chessText = ONE, warned }) => ({
  pages: { '/': `<a href="/chess">Chess</a>${home}`, '/chess': chess },
  diagnostics: warned.map((file) => warningAt(`.foliwake/tmp/combined-x1/content/${file}`)).join('\n'),
  sources: SEVERAL,
  files: { 'home/index.md': homeText, 'chess/showroom.md': chessText },
});

test('it is found on the address that the rules of its source give to the page', async () => {
  const { exit, output } = await crawl(showroom({ warned: ['chess/showroom.md'] }));
  assert.equal(exit, 0, output);
  assert.match(output, /1 on \/chess\n/);
});

test('a link that leads nowhere on another page than the one with the warning is a problem', async () => {
  const { exit, output } = await crawl(showroom({ home: nothing('Data'), warned: ['chess/showroom.md'] }));
  assert.equal(exit, 1);
  assert.match(output, /a link with the address "#" on \/: Data/);
  assert.match(output, / 1 problems/);
});

test('one more link that leads nowhere on that page is a problem, also with the same words', async () => {
  for (const words of ['Broken', 'Data']) {
    const chess = nothing('Data') + nothing(words);
    const { exit, output } = await crawl(showroom({ chess, warned: ['chess/showroom.md'] }));
    assert.equal(exit, 1);
    assert.match(output, new RegExp(`a link with the address "#" on /chess: ${words}`));
    assert.match(output, / 1 problems/);
  }
});

test('a warning about pictures only excuses no link', async () => {
  const warned = ['home/index.md', 'chess/showroom.md'];
  const site = showroom({ home: nothing('A board'), homeText: PICTURE, warned });
  const { exit, output } = await crawl(site);
  assert.equal(exit, 1);
  assert.match(output, /a link with the address "#" on \/: A board/);
});

const codeExamples = {
  'inline code': `\`${ONE.trim()}\`\n`,
  'a fence of backticks': `\`\`\`md\n${ONE}\`\`\`\n`,
  'a fence of tildes': `~~~md\n${ONE}~~~\n`,
  'indented lines': `An example:\n\n    ${ONE}`,
};

for (const [kind, example] of Object.entries(codeExamples)) {
  test(`a link that is only shown as code excuses none: ${kind}`, async () => {
    const site = (text) => showroom({ chessText: `${PICTURE}\n${text}`, warned: ['chess/showroom.md'] });
    assert.equal((await crawl(site(example))).exit, 1);
    const { exit, output } = await crawl(site(`${example}\n${ONE}`));
    assert.equal(exit, 0, output);
  });
}

test('the words of a link are compared as a reader sees them', async () => {
  const chessText = '[R&D](asset:chess/data)\n\n[1 &lt; 2](asset:chess/less)\n';
  const chess = nothing('R&#x26;D') + nothing('1 &#x3C; 2');
  const { exit, output } = await crawl(showroom({ chess, chessText, warned: ['chess/showroom.md'] }));
  assert.equal(exit, 0, output);
  assert.match(output, /2 on \/chess\n/);
});

test('a link that leads nowhere is a problem on a published site, and in dev without a warning', async () => {
  for (const diagnostics of ['', '<p>No diagnostics: every page is OK.</p>']) {
    const files = { 'content/index.md': ONE };
    const { exit, output } = await crawl({ pages: { '/': nothing('Data') }, diagnostics, files });
    assert.equal(exit, 1, output);
    assert.match(output, /a link with the address "#" on \/: Data/);
  }
});

const linkToFile = { '/': `<a href="${FILE}">Data</a>` };

test('any answer but the file is a problem, whatever dev says', async () => {
  for (const status of [403, 404, 502, 503]) {
    for (const diagnostics of ['', warningAt('content/index.md')]) {
      const files = { 'content/index.md': ONE };
      assert.equal((await crawl({ pages: linkToFile, status, diagnostics, files })).exit, 1, `${status}`);
    }
  }
});

test('a data file that is served is asked for its headers only', async () => {
  const { exit, requests } = await crawl({ pages: linkToFile, status: 200 });
  assert.equal(exit, 0);
  assert.deepEqual(requests, [`HEAD ${FILE}`]);
});
