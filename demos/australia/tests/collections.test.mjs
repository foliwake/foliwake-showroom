// The collections (models/, collections/, content/data/*.json): their rows, checked without the engine
// (`foliwake collection check` does it with the engine), and what no engine knows: that they agree with the story.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

const SOURCE_ROOT = 'content'; // the root of the source "content" in foliwake.config.json

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const readJson = (path) => JSON.parse(read(path));
const namesIn = (folder) => readdirSync(new URL(`../${folder}/`, import.meta.url))
  .filter((file) => file.endsWith('.json'))
  .map((file) => file.slice(0, -'.json'.length));

const collectionNames = namesIn('collections');
const configOf = (name) => readJson(`collections/${name}.json`);
const modelOf = (name) => readJson(`models/${configOf(name).model}.json`);
const rowsOf = (name) => readJson(`${SOURCE_ROOT}/${configOf(name).from.path}`);
const keysOf = (name) => rowsOf(name).map((row) => row[modelOf(name).key]);

/** One row of the hand-written table at the end of content/index.md, as a border renders it. */
function sourcesTableRow({ from, change, source_link_text, source_link }) {
  return `| ${from} | ${change} | [${source_link_text}](${source_link}) |`;
}

/** The rows of the table that follows "| Year | What changed | Source |" in content/index.md. */
function writtenSourcesTable() {
  const lines = read('content/index.md').split('\n');
  const start = lines.indexOf('| Year | What changed | Source |') + 2;
  const end = lines.findIndex((line, index) => index >= start && !line.startsWith('|'));
  return lines.slice(start, end);
}

/** The years in the `years:` settings of the chapters, as numbers. */
function chapterYears() {
  return read('content/index.md').split('\n')
    .filter((line) => line.startsWith('years: '))
    .flatMap((line) => line.slice('years: '.length).split(', '))
    .map(Number)
    .filter(Number.isInteger);
}

function checkRow(name, row, fields) {
  for (const field of fields) {
    const value = row[field.name] ?? null;
    if (field.required) assert.notEqual(value, null, `${name}: ${row.id} has no ${field.name}`);
    if (value !== null && field.type === 'ref') {
      assert.ok(keysOf(field.collection).includes(value), `${name}: ${row.id}.${field.name} = ${value} is unknown`);
    }
    if (value !== null && field.pattern) assert.match(value, new RegExp(field.pattern), `${name}: ${row.id}`);
  }
  const unknown = Object.keys(row).filter((key) => !fields.some((field) => field.name === key));
  assert.deepEqual(unknown, [], `${name}: ${row.id} has columns that its model does not name`);
}

test('every collection names its model and a data file in the content source, in the format of the plan', () => {
  assert.deepEqual(collectionNames.sort(), ['australia', 'borders', 'events']);
  for (const name of collectionNames) {
    const config = configOf(name);
    assert.equal(config.schema, 'foliwake-collection/1');
    assert.equal(config.from.source, 'content');
    assert.equal(modelOf(name).schema, 'foliwake-model/1');
    assert.ok(Array.isArray(rowsOf(name)), `${name}: the data file holds an array of rows`);
  }
});

test('every row has its required fields, a unique key, and references that resolve', () => {
  for (const name of collectionNames) {
    const { key, fields } = modelOf(name);
    assert.equal(new Set(keysOf(name)).size, rowsOf(name).length, `${name}: keys are unique`);
    assert.ok(fields.find((field) => field.name === key).public, `${name}: the key is public`);
    for (const row of rowsOf(name)) checkRow(name, row, fields);
  }
});

test('the names that the towns have today are the labels of the collection australia', () => {
  const labels = new Map(rowsOf('australia').map(({ id, label }) => [id, label]));
  const today = readJson('content/data/places.geojson').features.filter(({ properties }) => properties.to === null);
  for (const { properties } of today) {
    assert.equal(properties.name, labels.get(properties.id), properties.id);
  }
});

test('the table of sources at the end of the story is what the borders with a change render', () => {
  const rendered = rowsOf('borders')
    .filter(({ change }) => change)
    .toSorted((a, b) => a.from - b.from)
    .map(sourcesTableRow);
  assert.deepEqual(rendered, writtenSourcesTable());
});

test('every event is told in the story: a year of a chapter, and a document of a border or of the text', () => {
  const story = read('content/index.md');
  const documents = new Set(rowsOf('borders').map(({ source }) => source));
  assert.ok(rowsOf('events').length >= 6 && rowsOf('events').length <= 10);
  for (const { id, year, source } of rowsOf('events')) {
    assert.ok(chapterYears().includes(year), `${id}: ${year} is the year of no chapter`);
    assert.ok(documents.has(source) || story.includes(source), `${id}: "${source}" is not in the demo`);
  }
});

test('every reference in the story names a row of its collection', () => {
  const references = [...read('content/index.md').matchAll(/\]\(([a-z]+):([a-z0-9-]+)\)/g)];
  const named = references.filter(([, name]) => collectionNames.includes(name));
  assert.ok(named.some(([, name]) => name === 'borders') && named.some(([, name]) => name === 'events'));
  for (const [reference, name, key] of named) assert.ok(keysOf(name).includes(key), `${reference} names no row`);
});
