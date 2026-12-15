// The browser decoder of chess-openings/2 against the vectors it shares with the Python codec.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { decodePosition, FORMAT_TAG, meanRating, RecordError } from '../components/chess-explorer/opening-record.js';

const vectors = JSON.parse(readFileSync(new URL('./fixtures/record-v2.json', import.meta.url), 'utf8'));
const bytes = (hex) => new Uint8Array(Buffer.from(hex, 'hex'));
const asObject = (move) => Object.fromEntries(vectors.moveFields.map((field, i) => [field, move[i]]));

/** The mean in BigInt arithmetic: another way to the same answer. */
function meanInBigInt(rated, ratingSum) {
  const [count, sum] = [BigInt(rated), BigInt(ratingSum)];
  const floor = sum / count;
  const twice = 2n * (sum % count);
  const up = twice > count || (twice === count && floor % 2n === 1n);
  const mean = up ? floor + 1n : floor;
  return Number(mean > 65535n ? 65535n : mean);
}

test('the vectors are for this tag', () => assert.equal(vectors.format, FORMAT_TAG));

for (const { why, rated, ratingSum, rating } of vectors.means) {
  test(`mean rating: ${why}`, () => assert.equal(meanRating(rated, ratingSum), rating));
}

for (const { why, payload, moves } of vectors.positions) {
  test(`position: ${why}`, () => assert.deepEqual(decodePosition(bytes(payload)), moves.map(asObject)));
}

for (const { why, payload } of vectors.refused) {
  test(`refused: ${why}`, () => assert.throws(() => decodePosition(bytes(payload)), RecordError));
}

test('mean rating near every half step equals BigInt arithmetic', () => {
  for (const rated of [1, 2, 3, 4, 7, 1000, 65537, 2 ** 31 + 2, 5 * 10 ** 12]) {
    for (const mean of [0, 1, 2, 1499, 1500, 1501]) {
      const half = mean * rated + Math.floor(rated / 2);
      for (const sum of [half - 1, half, half + 1]) {
        if (sum > 0) assert.equal(meanRating(rated, sum), meanInBigInt(rated, sum), `${sum} / ${rated}`);
      }
    }
  }
});
