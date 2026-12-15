// Longitude and latitude to a flat map: meridians are vertical and parallels horizontal, as a surveyor ruled them.
// Distances are right along 27° S, the middle of the continent.

const MIDDLE = Math.cos((27 * Math.PI) / 180);
const DIGITS = 3;

/** One unit is one degree of latitude; y grows downwards, as on the screen. */
export const project = ([lon, lat]) => [lon * MIDDLE, -lat];

const textOf = (point) => project(point).map((value) => value.toFixed(DIGITS)).join(' ');

/** A MultiPolygon as the `d` of an SVG path. */
export function pathOf({ coordinates }) {
  return coordinates.flat().map((ring) => `M${ring.map(textOf).join('L')}Z`).join('');
}

/** The scale and the shift that put an extent (west, south, east, north) into the middle of a box of pixels. */
export function fit([west, south, east, north], box) {
  const [left, top] = project([west, north]);
  const [right, bottom] = project([east, south]);
  const scale = Math.min(box.width / (right - left), box.height / (bottom - top));
  return {
    scale,
    x: box.left + box.width / 2 - ((left + right) / 2) * scale,
    y: box.top + box.height / 2 - ((top + bottom) / 2) * scale,
  };
}

export function toPixels(point, { scale, x, y }) {
  const [px, py] = project(point);
  return [px * scale + x, py * scale + y];
}
