// Regions as sets of directed edges. Two regions that share a border hold the same edges in opposite directions, so a
// union is simple: join the sets and drop every edge whose opposite is there too. No geometry library is needed.

const keyOf = (from, to) => `${from}>${to}`;

/** A region of the rings `[[[lon, lat], …], …]`, each ring closed. */
export function regionOf(rings) {
  const region = new Map();
  for (const ring of rings) {
    ring.slice(1).forEach((to, index) => region.set(keyOf(ring[index], to), [ring[index], to]));
  }
  return region;
}

export function union(regions) {
  const joined = new Map(regions.flatMap((region) => [...region]));
  return new Map([...joined].filter(([, [from, to]]) => !joined.has(keyOf(to, from))));
}

/** Where the edge crosses the line on which coordinate `axis` (0 is longitude, 1 is latitude) equals `value`. */
function crossing([from, to], axis, value) {
  const share = (value - from[axis]) / (to[axis] - from[axis]);
  const other = Number((from[1 - axis] + share * (to[1 - axis] - from[1 - axis])).toFixed(3));
  return axis === 0 ? [value, other] : [other, value];
}

function splitEdge(edge, axis, value) {
  const [from, to] = edge;
  const crosses = (from[axis] - value) * (to[axis] - value) < 0;
  if (!crosses) return [edge];
  const middle = crossing(edge, axis, value);
  return [[from, middle], [middle, to]];
}

/** Puts a point on every edge that crosses the line. Do it to all regions, so that neighbours keep the same edges. */
export function splitAt(region, axis, value) {
  const edges = [...region.values()].flatMap((edge) => splitEdge(edge, axis, value));
  return new Map(edges.map(([from, to]) => [keyOf(from, to), [from, to]]));
}

/** The points where the kept edges stop at the line, in order, with `isEnd` for those an edge leads to. */
function looseEnds(edges, axis) {
  const balance = new Map();
  const count = (point, step) => {
    const { total = 0 } = balance.get(String(point)) ?? {};
    balance.set(String(point), { point, total: total + step });
  };
  for (const [from, to] of edges) {
    count(from, -1);
    count(to, 1);
  }
  return [...balance.values()]
    .filter(({ total }) => total !== 0)
    .map(({ point, total }) => ({ point, isEnd: total > 0 }))
    .sort((a, b) => a.point[1 - axis] - b.point[1 - axis]);
}

/** The part of the region on one side of the line: `side` is 1 for east or north of it, -1 for west or south. */
export function partOf(region, { axis, value, side }) {
  const isInside = (point) => (point[axis] - value) * side >= 0;
  const isOnLine = (point) => point[axis] === value;
  const edges = [...region.values()]
    .filter(([from, to]) => isInside(from) && isInside(to) && !(isOnLine(from) && isOnLine(to)));
  const ends = looseEnds(edges, axis);
  for (let index = 0; index < ends.length; index += 2) {
    const [first, second] = [ends[index], ends[index + 1]];
    edges.push(first.isEnd ? [first.point, second.point] : [second.point, first.point]);
  }
  return new Map(edges.map(([from, to]) => [keyOf(from, to), [from, to]]));
}

/** Walks along the edges until every one belongs to a closed ring. */
export function ringsOf(region) {
  const leaving = new Map();
  for (const [from, to] of region.values()) {
    leaving.set(String(from), [...(leaving.get(String(from)) ?? []), to]);
  }
  const rings = [];
  for (const [start] of region.values()) {
    while (leaving.get(String(start)).length > 0) rings.push(walk(start, leaving));
  }
  return rings;
}

function walk(start, leaving) {
  const ring = [start];
  do {
    const next = leaving.get(String(ring.at(-1))).pop();
    if (!next) throw new Error(`The border is open at ${ring.at(-1)}`);
    ring.push(next);
  } while (String(ring.at(-1)) !== String(start));
  return ring;
}
