// What the engine cannot know about this repository: that its parts agree with each other.
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

import { readWeek } from '../components/cafe-hours/hours.js';
import { guidePage } from '../tools/guide.mjs';

const MAX_COLUMNS = 120;
const FROM_CREATE_FOLIWAKE = 'scripts/components.js'; // the block loader, kept as `foliwake create` wrote it
const CODE_FOLDERS = ['components', 'scripts', 'styles', 'templates', 'tests', 'tools'];
const FRAGMENTS = ['nav.md', 'footer.md'];
const DRAWN = ['map.png']; // drawn for this demo, from drawings/
const IMAGE = /!\[[^\]]*\]\(([^)\s]+)/g;

const urlOf = (path) => new URL(`../${path}`, import.meta.url);
const read = (path) => readFileSync(urlOf(path), 'utf8');
const readJson = (path) => JSON.parse(read(path));
const pageFiles = readdirSync(urlOf('content/'), { recursive: true })
  .filter((file) => file.endsWith('.md') && !FRAGMENTS.includes(file));

/** The address a page gets from the rules of foliwake.config.json, which match the first rule that fits. */
function addressOf(file) {
  const { mappings } = readJson('foliwake.config.json').sites[0].sources[0];
  for (const { match, path } of mappings) {
    const pattern = new RegExp(`^${match.replace('.', '\\.').replace(/\{(\w+)\}/g, '(?<$1>[a-z0-9-]+)')}$`);
    const found = pattern.exec(file);
    if (found) return path.replace(/\{(\w+)\}/g, (_, name) => found.groups[name]);
  }
  return null;
}

function codeFiles() {
  return CODE_FOLDERS.flatMap((folder) => readdirSync(urlOf(`${folder}/`), { recursive: true })
    .map((file) => `${folder}/${file}`))
    .filter((file) => /\.(css|js|mjs)$/.test(file) && file !== FROM_CREATE_FOLIWAKE);
}

/** Every picture a page shows, as the name of its file. */
function picturesShown() {
  return [...pageFiles, ...FRAGMENTS].flatMap((file) => [...read(`content/${file}`).matchAll(IMAGE)])
    .map(([, path]) => path.split('/').pop());
}

test('every page has an entry in the link table with its address, and every entry has a page', () => {
  const links = readJson('references/cafe.json').sets['*'];
  const pages = Object.fromEntries(pageFiles.map((file) => [file.split('/').pop().slice(0, -3), addressOf(file)]));
  assert.deepEqual(Object.fromEntries(Object.entries(links).map(([name, { href }]) => [name, href])), pages);
});

test('the hours on the home page, on the visit page and in the footer are the same week', () => {
  const today = /^- \*\*Today\*\* (.+)$/m.exec(read('content/index.md'))[1];
  const visit = /:::cafe-hours\n[^]*?((?:^- .+\n)+)/m.exec(read('content/visit.md'))[1];
  const footer = /^14 Mill Lane, on the corner by the bakery\. (.+)\.$/m.exec(read('content/footer.md'))[1];
  const week = readWeek([today]);
  assert.ok(week);
  assert.deepEqual(readWeek(visit.trim().split('\n').map((line) => line.slice(2))), week);
  assert.deepEqual(readWeek([footer]), week);
});

test('every photo is a placeholder listed in photos.json, and every one listed is shown', () => {
  const { photos } = readJson('photos.json');
  const listed = photos.map(({ file }) => file).sort();
  const shown = [...new Set(picturesShown())].filter((file) => !DRAWN.includes(file)).sort();
  assert.deepEqual(shown, listed);
  for (const file of listed) assert.ok(existsSync(urlOf(`content/images/placeholders/${file}`)), file);
});

test('blocks and pages set no inline styles', () => {
  for (const file of codeFiles().filter((name) => name.endsWith('.js'))) {
    assert.doesNotMatch(read(file), /\.style\b|style=/, file);
  }
  for (const file of [...pageFiles, ...FRAGMENTS]) assert.doesNotMatch(read(`content/${file}`), /style=/, file);
});

test('the guide on the site is HOW-IT-IS-MADE.md', () => {
  assert.equal(read('content/how-this-is-made.md'), guidePage(read('HOW-IT-IS-MADE.md')), 'run: npm run guide');
});

test(`code lines have at most ${MAX_COLUMNS} columns`, () => {
  for (const file of codeFiles()) {
    read(file).split('\n').forEach((line, index) => {
      assert.ok(line.length <= MAX_COLUMNS, `${file}:${index + 1} has ${line.length} columns`);
    });
  }
});
