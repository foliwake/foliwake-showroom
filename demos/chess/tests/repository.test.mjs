// What the engine cannot know about this repository: that its parts agree with each other.
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

import { readOpening } from '../components/chess-explorer/opening-names.js';
import { guidePages } from '../tools/guide.mjs';

const MAX_COLUMNS = 120;
const NOT_OURS = /^scripts\/components\.js$|\.venv\//; // the loader of `foliwake create`, and Python packages
const CODE_FOLDERS = ['components', 'pipeline', 'scripts', 'styles', 'templates', 'tests', 'tools'];
// On showroom.foliwake.org two pages of its own replace index.md and how-this-is-made.md.
const NOT_LINKED = ['nav', 'footer', 'showroom', 'showroom-how-this-is-made'];

const byId = (a, b) => a.id.localeCompare(b.id);
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const pageNames = readdirSync(new URL('../content/', import.meta.url))
  .filter((file) => file.endsWith('.md'))
  .map((file) => file.slice(0, -'.md'.length))
  .filter((name) => !NOT_LINKED.includes(name));

function codeFiles() {
  return CODE_FOLDERS.flatMap((folder) => readdirSync(new URL(`../${folder}/`, import.meta.url), { recursive: true })
    .map((file) => `${folder}/${file}`))
    .filter((file) => /\.(css|js|mjs|py)$/.test(file) && !NOT_OURS.test(file));
}

test('every page has a row in the table of pages, and every row has a page', () => {
  const rows = JSON.parse(read('content/data/chess.json'));
  assert.deepEqual(rows.map(({ id }) => id).sort(), pageNames.sort());
});

/** A line of the list: `- Name: 1. e4 …`, or with the name as a reference, `- [Name](openings:B20): 1. e4 …`. */
const LISTED = /^- (?:\[(?<linked>[^\]]+)\]\(openings:(?<key>[^)]+)\)|(?<plain>[^:[]+)): (?<moves>1\. .+)$/;

/** The listed openings as a reader sees them: a reference keeps its words. */
function listedOpenings() {
  return read('content/index.md').split('\n').flatMap((line) => {
    const match = LISTED.exec(line);
    if (!match) return [];
    const { linked, plain, key, moves } = match.groups;
    return [{ line, name: linked ?? plain, key, moves }];
  });
}

test('every listed opening can be played', () => {
  const openings = listedOpenings();
  assert.ok(openings.length > 0);
  for (const { line, name, moves } of openings) assert.ok(readOpening(`${name}: ${moves}`), line);
});

test('every listed opening names its row of openings, with the same name and moves, and every row is listed', () => {
  const rows = JSON.parse(read('content/data/openings.json'));
  const listed = listedOpenings().map(({ name, key, moves }) => ({ id: key, name, moves }));
  assert.deepEqual(listed.toSorted(byId), rows.toSorted(byId));
});

const readIfPresent = (path) => (existsSync(new URL(`../${path}`, import.meta.url)) ? read(path) : null);

test('"How this is made" is PAGE.md with the data file of the first page', () => {
  const pages = guidePages(readIfPresent);
  assert.ok(pages.length > 0);
  for (const { file, text } of pages) {
    assert.equal(read(file), text, 'run: npm run guide');
    assert.ok(!text.includes('{{'), `${file} has a place that was not filled`);
  }
});

test(`code lines have at most ${MAX_COLUMNS} columns`, () => {
  for (const file of codeFiles()) {
    read(file).split('\n').forEach((line, index) => {
      assert.ok(line.length <= MAX_COLUMNS, `${file}:${index + 1} has ${line.length} columns`);
    });
  }
});
