// What the engine cannot know about this repository: that its parts agree with each other.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

const MAX_COLUMNS = 120;
const FROM_CREATE_FOLIWAKE = 'scripts/components.js'; // the block loader, kept as `foliwake create` wrote it
const CODE_FOLDERS = ['components', 'scripts', 'styles', 'templates', 'tests', 'tools'];
const NOT_LINKED = ['nav', 'footer'];

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const pageNames = readdirSync(new URL('../content/', import.meta.url))
  .filter((file) => file.endsWith('.md'))
  .map((file) => file.slice(0, -'.md'.length))
  .filter((name) => !NOT_LINKED.includes(name));

function codeFiles() {
  return CODE_FOLDERS.flatMap((folder) => readdirSync(new URL(`../${folder}/`, import.meta.url), { recursive: true })
    .map((file) => `${folder}/${file}`))
    .filter((file) => /\.(css|js|mjs)$/.test(file) && file !== FROM_CREATE_FOLIWAKE);
}

const minutesIn = (text) => text.match(/\d+ min (?:hands-on|waiting)/g) ?? [];

test('every page has a row in the table of pages, and every row has a page', () => {
  const rows = JSON.parse(read('content/data/kitchen.json'));
  assert.deepEqual(rows.map(({ id }) => id).sort(), pageNames.sort());
});

test('the shelf gives the same minutes as each recipe', () => {
  for (const line of read('content/index.md').split('\n').filter((text) => text.includes('](kitchen:'))) {
    const name = /\(kitchen:([a-z-]+)\)/.exec(line)[1];
    const block = /:::kitchen-time\n([^]*?):::/.exec(read(`content/${name}.md`))[1];
    assert.deepEqual(minutesIn(line), minutesIn(block), name);
  }
});

test('every recipe names its allergens', () => {
  const recipes = pageNames.filter((name) => read(`content/${name}.md`).includes(':::kitchen-ingredients'));
  assert.ok(recipes.length > 0);
  for (const name of recipes) assert.match(read(`content/${name}.md`), /^\*\*Contains\*\* /m, name);
});

/** The lines of the kitchen-ingredients block on a page: the line of what it makes, then the ingredients. */
function ingredientsOf(name) {
  const block = /:::kitchen-ingredients\n([^]*?):::/.exec(read(`content/${name}.md`))[1];
  const lines = block.split('\n').filter((line) => line && !line.startsWith('#'));
  return { makes: lines[0], items: lines.slice(1).map((line) => line.slice('- '.length)) };
}

test('every recipe writes "Servings: 4" and "Name: amount", as the labels of kitchen-ingredients say', () => {
  const recipes = pageNames.filter((name) => read(`content/${name}.md`).includes(':::kitchen-ingredients'));
  for (const name of recipes) {
    const { makes, items } = ingredientsOf(name);
    assert.match(makes, /^[^:]+: \d+$/, name);
    for (const item of items) assert.match(item, /^[^:]+: \S/, `${name}: ${item}`);
  }
});

test('the first steps name a sentence of the soup and the number of pages that the dashboard shows', () => {
  const steps = read('content/how-this-is-made.md');
  const [, sentence] = /^> (.+)$/m.exec(steps);
  assert.ok(read('content/lentil-soup.md').includes(sentence), sentence);
  const named = [...steps.matchAll(/Publish (\d+) pages/g)].map((match) => Number(match[1]));
  const published = pageNames.length + NOT_LINKED.length;
  assert.ok(named.length > 0);
  assert.deepEqual(named, named.map(() => published));
});

test(`code lines have at most ${MAX_COLUMNS} columns`, () => {
  for (const file of codeFiles()) {
    read(file).split('\n').forEach((line, index) => {
      assert.ok(line.length <= MAX_COLUMNS, `${file}:${index + 1} has ${line.length} columns`);
    });
  }
});
