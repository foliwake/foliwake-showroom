// Step 2: builds the borders of every year from the borders collection. Run it after every change of its rows:
//   npm run borders
// Reads content/data/borders.json (one row per border decision), content/data/australia.json (the names),
// geometry.json (where names are drawn, and the ruled lines) and outlines/states.json.
// Writes content/data/colonies.geojson and content/data/lines.geojson.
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
  if (!match) throw new Error(`Cannot read the limit "${text}" in content/data/borders.json`);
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

/** "NSW; QLD south of 10.617" → the parts of today's states that the border takes in. */
const landOf = (border) => border.land.split('; ').map(readLand);

/** The properties of one shape, in the order of the published file: its colony's id, not the border's. */
function areaProperties(border, names, geometry) {
  const { colony: id, from, to, source } = border;
  const labels = geometry.borderLabels[border.id] ?? geometry.labels[id];
  return { id, from, to, source, name: names.get(id), labels };
}

function areaFeature(border, names, geometry, states) {
  const parts = landOf(border).map(({ state, limits }) => limits.reduce(partOf, states[state]));
  return feature(areaProperties(border, names, geometry), polygonsOf(ringsOf(union(parts))));
}

/** A parallel or a meridian across the whole map, as the documents name it. */
function lineFeature({ text, from, to }) {
  const [, degrees, direction] = LINE.exec(text);
  const coordinates = direction === 'E'
    ? [[Number(degrees), FRAME.north], [Number(degrees), FRAME.south]]
    : [[FRAME.west, -degrees], [FRAME.east, -degrees]];
  return { type: 'Feature', properties: { text, from, to }, geometry: { type: 'LineString', coordinates } };
}

const borders = readJson('../content/data/borders.json');
const names = new Map(readJson('../content/data/australia.json').map(({ id, label }) => [id, label]));
const geometry = readJson('geometry.json');
const allLimits = borders.flatMap(landOf).flatMap(({ limits }) => limits);
const states = splitAllStates(readJson('outlines/states.json'), allLimits);

const areas = borders.map((border) => areaFeature(border, names, geometry, states));
writeCollection('../content/data/colonies.geojson', areas);
writeCollection('../content/data/lines.geojson', geometry.lines.map(lineFeature));
