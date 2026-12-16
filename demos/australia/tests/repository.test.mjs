// What the engine cannot know about this folder: that its parts agree with each other.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

import { guidePage } from '../tools/guide.mjs';

const MAX_COLUMNS = 120;
const FROM_CREATE_FOLIWAKE = 'scripts/components.js'; // the block loader, kept as `foliwake create` wrote it
const CODE_FOLDERS = ['components', 'pipeline', 'scripts', 'styles', 'templates', 'tests', 'tools', 'voice'];
const NOT_LINKED = ['nav', 'footer'];

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const featuresIn = (name) => JSON.parse(read(`content/data/${name}.geojson`)).features;
const idsIn = (name) => featuresIn(name).map(({ properties }) => properties.id);
const pageNames = readdirSync(new URL('../content/', import.meta.url))
  .filter((file) => file.endsWith('.md'))
  .map((file) => file.slice(0, -'.md'.length))
  .filter((name) => !NOT_LINKED.includes(name));

function codeFiles() {
  return CODE_FOLDERS.flatMap((folder) => readdirSync(new URL(`../${folder}/`, import.meta.url), { recursive: true })
    .map((file) => `${folder}/${file}`))
    .filter((file) => /\.(css|js|mjs|sh)$/.test(file) && file !== FROM_CREATE_FOLIWAKE);
}

test('the link table has every page with its address, and every name of the map without one', () => {
  const entries = Object.entries(JSON.parse(read('references/australia.json')).sets['*']);
  const pages = entries.filter(([, { href }]) => href).map(([name]) => name);
  const places = entries.filter(([, { href }]) => !href).map(([name]) => name);
  assert.deepEqual(pages.sort(), pageNames.sort());
  assert.deepEqual(places.sort(), [...new Set([...idsIn('colonies'), ...idsIn('places')])].sort());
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
