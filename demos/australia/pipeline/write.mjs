// Writes the files of the pipeline: one ring or one feature on a line, so that a difference in Git can be read.
import { writeFileSync } from 'node:fs';

const inPipeline = (path) => new URL(path, import.meta.url);

function write(path, text) {
  writeFileSync(inPipeline(path), text);
  console.log(`${path}: ${Math.round(text.length / 1024)} KB`);
}

export function feature(properties, polygons) {
  return { type: 'Feature', properties, geometry: { type: 'MultiPolygon', coordinates: polygons } };
}

export function writeCollection(path, features) {
  const lines = features.map((item) => JSON.stringify(item)).join(',\n');
  write(path, `{"type": "FeatureCollection", "features": [\n${lines}\n]}\n`);
}

export function writeRings(path, states) {
  const entries = Object.entries(states).map(([code, rings]) => {
    return `"${code}": [\n${rings.map((ring) => JSON.stringify(ring)).join(',\n')}\n]`;
  });
  write(path, `{\n${entries.join(',\n')}\n}\n`);
}
