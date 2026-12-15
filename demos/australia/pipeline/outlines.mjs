// Step 1, rarely needed: takes the outlines of today's states and of the countries around them from Natural Earth.
//   sh pipeline/outlines.sh      downloads the file and runs this
// Writes outlines/states.json, the input of borders.mjs, and the map's neighbours.geojson.
import { readShapefile } from './shapefile.mjs';
import { doubleArea, junctionsOf, polygonsOf, simplifyRing } from './rings.mjs';
import { regionOf, ringsOf, union } from './regions.mjs';
import { feature, writeCollection, writeRings } from './write.mjs';

const STATES = {
  'Western Australia': 'WA',
  'Northern Territory': 'NT',
  'South Australia': 'SA',
  Queensland: 'QLD',
  'New South Wales': 'NSW',
  Victoria: 'VIC',
  Tasmania: 'TAS',
  'Australian Capital Territory': 'ACT',
  'Jervis Bay Territory': 'JBT',
};
const NEIGHBOURS = ['IDN', 'PNG', 'NZL', 'TLS', 'SLB', 'VUT', 'NCL', 'MYS', 'BRN', 'FJI'];
const FRAME = { west: 88, south: -50, east: 180, north: 6 };
const STATE_DETAIL = { tolerance: 0.02, smallest: 0.001 }; // degrees and square degrees: about 2 km and 12 km²
const NEIGHBOUR_DETAIL = { tolerance: 0.06, smallest: 0.03 };

const round = (ring) => ring.map((point) => point.map((value) => Number(value.toFixed(3))));
const isDistinct = (point, index, ring) => index === 0 || String(point) !== String(ring[index - 1]);
const isLargeEnough = (smallest) => (ring) => Math.abs(doubleArea(ring)) / 2 >= smallest;

function isInFrame(ring) {
  return ring.every(([lon, lat]) => lon > FRAME.west && lon < FRAME.east && lat > FRAME.south && lat < FRAME.north);
}

/** Simplifies all rings together, so that a border stays the same line for the states on both sides. */
function simplifyAll(records, { tolerance, smallest }) {
  const rounded = records.map(({ rings }) => rings.map((ring) => round(ring).filter(isDistinct)));
  const junctions = junctionsOf(rounded.flat());
  return rounded.map((rings) => rings
    .filter(isLargeEnough(smallest))
    .map((ring) => simplifyRing(ring, junctions, tolerance)));
}

function writeStates(records) {
  const states = records.filter(({ adm0_a3: country, name }) => country === 'AUS' && STATES[name]);
  const rings = simplifyAll(states, STATE_DETAIL);
  const named = Object.entries(STATES).map(([name, code]) => [code, rings[states.findIndex((s) => s.name === name)]]);
  writeRings('outlines/states.json', Object.fromEntries(named));
}

function writeNeighbours(records) {
  const provinces = records.filter(({ adm0_a3: country }) => NEIGHBOURS.includes(country));
  const land = ringsOf(union(provinces.map(({ rings }) => regionOf(rings))));
  const [rings] = simplifyAll([{ rings: land.filter(isInFrame) }], NEIGHBOUR_DETAIL);
  writeCollection('../content/data/neighbours.geojson', [feature({}, polygonsOf(rings))]);
}

const records = readShapefile(process.argv[2], ['adm0_a3', 'name']);
writeStates(records);
writeNeighbours(records);
