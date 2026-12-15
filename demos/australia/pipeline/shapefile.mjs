// Reads the polygons and the attributes of a shapefile: only what Natural Earth's admin-1 file needs.
// Format: ESRI Shapefile Technical Description (1998) for .shp, dBASE III for .dbf.
import { readFileSync } from 'node:fs';

const SHP_HEADER = 100;
const RECORD_HEADER = 8;
const POLYGON = 5;
const DBF_FIELDS_START = 32;
const DBF_FIELD_LENGTH = 32;
const DBF_FIELDS_END = 0x0d;

/** The rings of one polygon record; `start` is the position of its shape type. */
function readRings(shp, start) {
  if (shp.readInt32LE(start) !== POLYGON) return [];
  const ringCount = shp.readInt32LE(start + 36);
  const pointCount = shp.readInt32LE(start + 40);
  const pointsStart = start + 44 + ringCount * 4;
  const ringStarts = Array.from({ length: ringCount }, (_, index) => shp.readInt32LE(start + 44 + index * 4));
  const points = Array.from({ length: pointCount }, (_, index) => [
    shp.readDoubleLE(pointsStart + index * 16),
    shp.readDoubleLE(pointsStart + index * 16 + 8),
  ]);
  return ringStarts.map((first, index) => points.slice(first, ringStarts[index + 1]));
}

function readShapes(shp) {
  const shapes = [];
  let position = SHP_HEADER;
  while (position < shp.length) {
    const words = shp.readInt32BE(position + 4); // the length is counted in 16-bit words
    shapes.push(readRings(shp, position + RECORD_HEADER));
    position += RECORD_HEADER + words * 2;
  }
  return shapes;
}

/** Text of a fixed width, filled up with zero bytes or spaces. */
function textOf(dbf, start, length) {
  return dbf.toString('utf8', start, start + length).replace(/\0.*$/s, '').trim();
}

function readFields(dbf) {
  const fields = [];
  let offset = 1; // the first byte of a record is its deletion mark
  for (let at = DBF_FIELDS_START; dbf[at] !== DBF_FIELDS_END; at += DBF_FIELD_LENGTH) {
    const name = textOf(dbf, at, 11);
    const length = dbf[at + 16];
    fields.push({ name, offset, length });
    offset += length;
  }
  return fields;
}

function readRows(dbf, names) {
  const fields = readFields(dbf).filter((field) => names.includes(field.name));
  const rowCount = dbf.readUInt32LE(4);
  const headerLength = dbf.readUInt16LE(8);
  const rowLength = dbf.readUInt16LE(10);
  return Array.from({ length: rowCount }, (_, index) => {
    const start = headerLength + index * rowLength;
    const read = ({ offset, length }) => textOf(dbf, start + offset, length);
    return Object.fromEntries(fields.map((field) => [field.name, read(field)]));
  });
}

/** Every record of `<path>.shp` and `<path>.dbf` as `{ <name>: value, rings }`, for the attributes in `names`. */
export function readShapefile(path, names) {
  const shapes = readShapes(readFileSync(`${path}.shp`));
  const rows = readRows(readFileSync(`${path}.dbf`), names);
  return rows.map((row, index) => ({ ...row, rings: shapes[index] }));
}
