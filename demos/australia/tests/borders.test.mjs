// The borders of every year: complete, without gaps and overlaps, and built from the table as it is now.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { changeYears, existsIn } from '../components/australia-map/files.js';
import { doubleArea, junctionsOf, simplifyRing } from '../pipeline/rings.mjs';
import { partOf, regionOf, ringsOf, splitAt, union } from '../pipeline/regions.mjs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const { features: colonies } = JSON.parse(read('content/data/colonies.geojson'));
const sizeOf = (rings) => Math.abs(rings.reduce((sum, ring) => sum + doubleArea(ring), 0)) / 2;

const namesIn = (year) => colonies.filter((area) => existsIn(area, year)).map(({ properties }) => properties.id).sort();
const sizeIn = (year) => colonies.filter((area) => existsIn(area, year))
  .reduce((sum, { geometry }) => sum + sizeOf(geometry.coordinates.flat()), 0);

test('the table gives the borders that the story tells', () => {
  assert.deepEqual(namesIn(1787), []);
  assert.deepEqual(namesIn(1788), ['new-south-wales']);
  assert.deepEqual(namesIn(1836), ['new-south-wales', 'south-australia', 'van-diemens-land', 'western-australia']);
  assert.deepEqual(namesIn(1901), ['new-south-wales', 'northern-territory-sa', 'queensland', 'south-australia',
    'tasmania', 'victoria', 'western-australia']);
  assert.equal(namesIn(1940).length, 9, 'six states, two territories and Jervis Bay');
});

test('from 1829 on the colonies cover the continent in every year, without gaps and overlaps', () => {
  const continent = sizeOf(Object.values(JSON.parse(read('pipeline/outlines/states.json'))).flat());
  const torresStrait = 0.05; // square degrees: the islands that joined Queensland in 1879
  const rounding = 0.0005; // about 5 square kilometres, from points rounded to three decimals
  for (const year of changeYears(colonies).filter((change) => change >= 1829)) {
    const missing = continent - sizeIn(year);
    assert.ok(Math.abs(missing) < (year < 1879 ? torresStrait : rounding), `${year}: ${missing} square degrees`);
  }
});

test('the files in content/data are built from the table as it is now', () => {
  const files = ['content/data/colonies.geojson', 'content/data/lines.geojson'];
  const before = files.map(read);
  execFileSync(process.execPath, [new URL('../pipeline/borders.mjs', import.meta.url).pathname]);
  assert.deepEqual(files.map(read), before, 'the files were old; npm run borders has now written them again');
});

test('a region is cut along a line, and its parts join to the same region', () => {
  const square = regionOf([[[0, 0], [0, 4], [4, 4], [4, 0], [0, 0]]]);
  const split = splitAt(square, 0, 1);
  const west = partOf(split, { axis: 0, value: 1, side: -1 });
  const east = partOf(split, { axis: 0, value: 1, side: 1 });
  assert.equal(sizeOf(ringsOf(west)), 4);
  assert.equal(sizeOf(ringsOf(east)), 12);
  assert.equal(sizeOf(ringsOf(union([west, east]))), 16);
});

test('two neighbours keep the same border when it is simplified', () => {
  const border = [[2, 0], [2.01, 1], [1.99, 2], [2.5, 3], [2, 4]];
  const left = [[0, 0], [0, 4], ...border.toReversed(), [0, 0]];
  const right = [...border, [4, 4], [4, 0], [2, 0]];
  const junctions = junctionsOf([left, right]);
  const onBorder = (ring) => new Set(ring.filter(([x]) => x > 1.9 && x < 3).map(String));
  const [a, b] = [left, right].map((ring) => onBorder(simplifyRing(ring, junctions, 0.1)));
  assert.deepEqual([...a].sort(), [...b].sort());
  assert.equal(a.has('2.01,1'), false);
});
