// What the engine cannot know about this repository: that its parts agree with each other.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

import { readOpening } from '../components/chess-explorer/opening-names.js';
import { guidePage } from '../tools/guide.mjs';

const MAX_COLUMNS = 120;
const NOT_OURS = /^scripts\/components\.js$|\.venv\//; // the loader of `foliwake create`, and Python packages
const CODE_FOLDERS = ['components', 'pipeline', 'scripts', 'styles', 'templates', 'tests', 'tools'];
const NOT_LINKED = ['nav', 'footer', 'showroom']; // showroom.md replaces index.md on showroom.foliwake.org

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

test('every page has an entry in the link table, and every entry has a page', () => {
  const links = JSON.parse(read('references/chess.json')).sets['*'];
  assert.deepEqual(Object.keys(links).sort(), pageNames.sort());
});

test('every listed opening can be played', () => {
  const lines = read('content/index.md').split('\n').filter((line) => /^- .*: 1\. /.test(line));
  assert.ok(lines.length > 0);
  for (const line of lines) assert.ok(readOpening(line.slice('- '.length)), line);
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
