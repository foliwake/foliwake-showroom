// Step 2: builds the borders of every year from the table in borders.json. Run it after every change of the table:
//   npm run borders
// Reads outlines/states.json. Writes content/data/colonies.geojson and content/data/lines.geojson.
// The same input always gives the same bytes. Needs no network.
import { readFileSync } from 'node:fs';
import { partOf, regionOf, ringsOf, splitAt, union } from './regions.mjs';
import { polygonsOf } from './rings.mjs';
import { feature, writeCollection } from './write.mjs';

const LIMIT = /^(east|west|south) of (\d+(?:\.\d+)?)$/;
const LINE = /^(\d+)° ([ES])$/;
const FRAME = { west: 105, south: -48, east: 160, north: -6 };

const readJson = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));

/** "east of 135" → the side of a line. Latitudes are written without a sign: all of Australia is south. */
function readLimit(text) {
  const match = LIMIT.exec(text);
  if (!match) throw new Error(`Cannot read the limit "${text}" in borders.json`);
  const [, direction, degrees] = match;
  if (direction === 'south') return { axis: 1, value: -degrees, side: -1 };
  return { axis: 0, value: Number(degrees), side: direction === 'east' ? 1 : -1 };
}

/** "QLD east of 141, south of 10.617" → `{ state: 'QLD', limits: […] }` */
function readLand(text) {
  const [state, ...rest] = text.split(' ');
  return { state, limits: rest.length > 0 ? rest.join(' ').split(', ').map(readLimit) : [] };
}

function splitAllStates(outlines, limits) {
  const split = (region) => limits.reduce((result, { axis, value }) => splitAt(result, axis, value), region);
  return Object.fromEntries(Object.entries(outlines).map(([state, rings]) => [state, split(regionOf(rings))]));
}

function areaFeature({ land, labels, ...area }, names, states) {
  const parts = land.map(readLand).map(({ state, limits }) => limits.reduce(partOf, states[state]));
  const { name, labels: usualLabels } = names[area.id];
  const properties = { ...area, name, labels: labels ?? usualLabels };
  return feature(properties, polygonsOf(ringsOf(union(parts))));
}

/** A parallel or a meridian across the whole map, as the documents name it. */
function lineFeature({ text, from, to }) {
  const [, degrees, direction] = LINE.exec(text);
  const coordinates = direction === 'E'
    ? [[Number(degrees), FRAME.north], [Number(degrees), FRAME.south]]
    : [[FRAME.west, -degrees], [FRAME.east, -degrees]];
  return { type: 'Feature', properties: { text, from, to }, geometry: { type: 'LineString', coordinates } };
}

const { names, areas, lines } = readJson('borders.json');
const allLimits = areas.flatMap(({ land }) => land).flatMap((text) => readLand(text).limits);
const states = splitAllStates(readJson('outlines/states.json'), allLimits);

writeCollection('../content/data/colonies.geojson', areas.map((area) => areaFeature(area, names, states)));
writeCollection('../content/data/lines.geojson', lines.map(lineFeature));
