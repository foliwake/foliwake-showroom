// The story: the years that its chapters tell, and where the map stands.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { lineAt, progressAt } from '../components/australia-map/cards.js';
import { changeYears, existsIn } from '../components/australia-map/files.js';
import { nextStation } from '../components/australia-map/paging.js';
import { fit, project, toPixels } from '../components/australia-map/projection.js';
import { findStops, sentencesOf, splitSentences } from '../components/australia-map/sentences.js';
import { readChapters } from '../voice/chapters.mjs';

const read = (path) => readFileSync(new URL(`../content/${path}`, import.meta.url), 'utf8');
const featuresOf = (name) => JSON.parse(read(`data/${name}.geojson`)).features;
const [colonies, places] = [featuresOf('colonies'), featuresOf('places')];
const named = [...colonies, ...places];
const listOf = (text) => text?.split(', ') ?? [];
const chapters = readChapters().map((chapter) => ({ ...chapter, years: listOf(chapter.settings.years) }));

/** Border changes that the text does not tell. The map then shows them together with the next year. */
const NOT_TOLD = [];

test('every year of a chapter is said in its text, in this order', () => {
  for (const { id, years, sentences } of chapters) assert.doesNotThrow(() => findStops(years, sentences), id);
  assert.deepEqual(chapters.filter(({ years }) => years.length === 0).map(({ id }) => id), ['before-1788']);
});

test('the years go forward through the whole story', () => {
  const years = chapters.flatMap((chapter) => chapter.years);
  assert.equal(years.at(-1), 'today');
  assert.deepEqual(years.slice(0, -1), years.slice(0, -1).toSorted());
});

test('no border changes in a year that no chapter tells', () => {
  const told = chapters.flatMap(({ years }) => years).map(Number);
  assert.deepEqual(changeYears(colonies).filter((year) => !told.includes(year)), NOT_TOLD);
});

test('at every year of a chapter after its first, the map shows something new', () => {
  const begins = new Set(named.map(({ properties }) => String(properties.from)));
  for (const { id, years } of chapters) {
    for (const year of years.slice(1)) assert.ok(year === 'today' || begins.has(year), `${id}: ${year}`);
  }
});

test('what a chapter points out exists in one of its years', () => {
  for (const { id, years, settings } of chapters) {
    for (const name of listOf(settings.show)) {
      const found = named.filter((item) => item.properties.id === name);
      const numbers = years.map((year) => (year === 'today' ? 1940 : Number(year)));
      assert.ok(numbers.some((year) => found.some((item) => existsIn(item, year))), `${id}: ${name}`);
    }
    const town = settings['picture-place'];
    assert.ok(!town || places.some(({ properties }) => properties.id === town), `${id}: ${town}`);
  }
});

test('a year counts from the beginning of its sentence, also when an earlier sentence says another year', () => {
  const sentences = sentencesOf(['1859–1862: A title', 'In 1824 it began. In 1861 it moved. In 1862 it grew.']);
  assert.deepEqual(findStops(['1859', '1861', '1862'], sentences).map(({ sentence }) => sentence), [0, 2, 3]);
  assert.throws(() => findStops(['1862', '1861', '1859'], sentences), /does not say "1859"/);
});

test('sentences end where a new one begins, not at every full stop', () => {
  const text = 'They were 3.6 km too far west. In Mabo v Queensland (No 2), it fell. “None.” A last one.';
  assert.deepEqual(splitSentences(text).map(({ start, end }) => text.slice(start, end).trim()),
    ['They were 3.6 km too far west.', 'In Mabo v Queensland (No 2), it fell.', '“None.”', 'A last one.']);
});

test('one reads a card from its first line to its last, and the line is always in sight', () => {
  for (const size of [{ height: 400, space: 600, way: 300 }, { height: 900, space: 500, way: 700 }]) {
    assert.equal(lineAt(0, size), 0);
    assert.equal(Math.round(lineAt(1, size)), size.height);
    for (const progress of [0, 0.2, 0.5, 0.8, 1]) {
      const line = lineAt(progress, size);
      const scrolled = Math.min(progress * size.way, Math.max(size.height - size.space, 0));
      assert.ok(line >= scrolled && line <= scrolled + size.space, `${progress}`);
      assert.ok(Math.abs(progressAt(line, size) - progress) < 1e-9, `${progress}`);
    }
  }
});

test('Space goes to the next station and back, and leaves the ends to the browser', () => {
  const stations = [0, 500, 530, 900];
  assert.equal(nextStation(stations, 1, 0), 500);
  assert.equal(nextStation(stations, 1, 500), 900, 'two stations close together are one');
  assert.equal(nextStation(stations, -1, 900), 500);
  assert.equal(nextStation(stations, 1, 900), undefined);
});

test('an extent is put into the middle of the box, with its shape kept', () => {
  const box = { left: 100, top: 0, width: 400, height: 200 };
  const view = fit([130, -30, 140, -20], box);
  const [x, y] = toPixels([135, -25], view);
  assert.ok(Math.abs(x - 300) < 1e-6 && Math.abs(y - 100) < 1e-6);
  assert.equal(view.scale, 20);
  assert.deepEqual(project([0, -10]), [0, 10]);
});
