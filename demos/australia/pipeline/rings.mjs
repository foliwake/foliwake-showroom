// Plain geometry of closed rings: area, simplification, and rings sorted into GeoJSON polygons.

/** Twice the signed area: above 0 for a ring that runs counter-clockwise. */
export function doubleArea(ring) {
  return ring.slice(1).reduce((sum, [x, y], index) => sum + ring[index][0] * y - x * ring[index][1], 0);
}

function distanceToLine([x, y], [ax, ay], [bx, by]) {
  const length = Math.hypot(bx - ax, by - ay);
  if (length === 0) return Math.hypot(x - ax, y - ay);
  return Math.abs((bx - ax) * (ay - y) - (ax - x) * (by - ay)) / length;
}

/** Douglas–Peucker: the points of the line that matter, none of the others farther than `tolerance`. */
export function simplifyLine(line, tolerance) {
  const [first, last] = [line[0], line.at(-1)];
  const distances = line.map((point) => distanceToLine(point, first, last));
  const farthest = distances.indexOf(Math.max(...distances));
  if (distances[farthest] <= tolerance) return [first, last];
  const left = simplifyLine(line.slice(0, farthest + 1), tolerance);
  return [...left, ...simplifyLine(line.slice(farthest), tolerance).slice(1)];
}

/** The points where more than two borders meet. They must stay, or neighbours would no longer fit. */
export function junctionsOf(rings) {
  const neighbours = new Map();
  const note = (point, other) => {
    neighbours.set(String(point), (neighbours.get(String(point)) ?? new Set()).add(String(other)));
  };
  for (const ring of rings) {
    ring.slice(1).forEach((point, index) => {
      note(point, ring[index]);
      note(ring[index], point);
    });
  }
  return new Set([...neighbours].filter(([, others]) => others.size > 2).map(([point]) => point));
}

/** The same points in the same order for both neighbours, whichever way each of them runs along the border. */
function simplifyShared(line, tolerance) {
  const isForward = String(line[0]) < String(line.at(-1));
  if (isForward) return simplifyLine(line, tolerance);
  return simplifyLine(line.toReversed(), tolerance).reverse();
}

/** The point farthest from the first one; of two equally far ones, the first in the order of their text. */
function farthestFrom(first, points) {
  const far = (point) => Math.hypot(point[0] - first[0], point[1] - first[1]);
  return points.toSorted((a, b) => far(b) - far(a) || (String(a) < String(b) ? -1 : 1))[0];
}

/** Where a ring is cut into lines: at its junctions, or at two points that do not depend on where the ring starts. */
function stopsOf(open, junctions) {
  const found = open.filter((point) => junctions.has(String(point)));
  if (found.length > 1) return found;
  const first = found[0] ?? open.toSorted((a, b) => (String(a) < String(b) ? -1 : 1))[0];
  return [first, farthestFrom(first, open)];
}

export function simplifyRing(ring, junctions, tolerance) {
  const open = ring.slice(0, -1);
  const stops = new Set(stopsOf(open, junctions).map(String));
  const start = open.findIndex((point) => stops.has(String(point)));
  const points = [...open.slice(start), ...open.slice(0, start), open[start]];
  const cuts = points.flatMap((point, index) => (stops.has(String(point)) ? [index] : []));
  return cuts.slice(1).reduce((result, stop, index) => {
    return [...result, ...simplifyShared(points.slice(cuts[index], stop + 1), tolerance).slice(1)];
  }, [points[0]]);
}

function contains(ring, [x, y]) {
  return ring.slice(1).reduce((inside, [bx, by], index) => {
    const [ax, ay] = ring[index];
    const crosses = (ay > y) !== (by > y) && x < ax + ((y - ay) / (by - ay)) * (bx - ax);
    return crosses ? !inside : inside;
  }, false);
}

/** GeoJSON coordinates: outer rings counter-clockwise, each followed by its holes. A shapefile runs the other way. */
export function polygonsOf(shapefileRings) {
  const rings = shapefileRings.map((ring) => ring.toReversed());
  const polygons = rings.filter((ring) => doubleArea(ring) > 0).map((ring) => [ring]);
  for (const hole of rings.filter((ring) => doubleArea(ring) < 0)) {
    polygons.find(([outer]) => contains(outer, hole[0])).push(hole);
  }
  return polygons;
}
