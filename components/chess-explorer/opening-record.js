// The payload of one position, format tag `chess-openings/2` (HOW-IT-IS-MADE.md, section 13).
// The writer is pipeline/opening_record.py; both are tested against tests/fixtures/record-v2.json.
//
// The record is exact: it holds the number of rated games and the sum of their ratings, not a mean.
// The mean is computed here, in integers, when a position is decoded.
export const FORMAT_TAG = 'chess-openings/2';
const MAX_VARINT_BYTES = 8;
const MAX_MEAN = 0xffff;
const MAX_PROMOTION = 4;
const FILES = 'abcdefgh';
const PROMOTIONS = ['', 'n', 'b', 'r', 'q'];

/** Thrown for a payload that breaks a rule of chess-openings/2. */
export class RecordError extends Error {
  name = 'RecordError';
}

/**
 * The shown mean rating: rounded half to even, at most 65 535; 0 (unknown) when no game was rated.
 *
 * `ratingSum / rated` alone could round to a wrong neighbour for large sums. Every step below is exact for
 * integers up to 2^53 - 1: the remainder, the whole quotient, and twice the remainder (a power-of-two scaling).
 */
export function meanRating(rated, ratingSum) {
  if (rated === 0) return 0;
  const remainder = ratingSum % rated;
  const quotient = (ratingSum - remainder) / rated;
  const aboveHalf = 2 * remainder > rated;
  const oddTie = 2 * remainder === rated && quotient % 2 === 1;
  return Math.min(aboveHalf || oddTie ? quotient + 1 : quotient, MAX_MEAN);
}

/** The moves of a position, most played first: [{ uci, white, draws, black, rated, ratingSum, rating }]. */
export function decodePosition(payload) {
  const cursor = { payload, at: 0 };
  const count = readVarint(cursor);
  if (count === 0) throw new RecordError('a position has at least one move');
  const moves = [];
  for (let i = 0; i < count; i += 1) moves.push(readMove(cursor));
  if (cursor.at !== payload.length) throw new RecordError('bytes left over after the last move');
  return moves;
}

function readMove(cursor) {
  const code = readMoveCode(cursor);
  const white = readVarint(cursor);
  const draws = readVarint(cursor);
  const black = readVarint(cursor);
  const rated = readVarint(cursor);
  const ratingSum = readVarint(cursor);
  checkRatings(white + draws + black, rated, ratingSum);
  return { uci: decodeMove(code), white, draws, black, rated, ratingSum, rating: meanRating(rated, ratingSum) };
}

/** The move as UCI text, such as e2e4 or a7a8q, of its code: from | to << 6 | promotion << 12. */
function decodeMove(code) {
  return squareName(code & 63) + squareName((code >> 6) & 63) + PROMOTIONS[code >> 12];
}

const squareName = (index) => FILES[index % 8] + String(Math.floor(index / 8) + 1);

function readMoveCode(cursor) {
  const { payload, at } = cursor;
  if (at + 2 > payload.length) throw new RecordError('the payload ends inside a move');
  const code = payload[at] | (payload[at + 1] << 8);
  if (code >> 12 > MAX_PROMOTION) throw new RecordError('not a move code');
  cursor.at = at + 2;
  return code;
}

function checkRatings(games, rated, ratingSum) {
  if (rated > games) throw new RecordError('more rated games than games');
  if ((rated === 0) !== (ratingSum === 0)) {
    throw new RecordError('a rating sum without rated games, or rated games without a sum');
  }
}

/** Unsigned LEB128 in plain numbers: bit operations would cut the value to 32 bits. */
function readVarint(cursor) {
  const { payload, at } = cursor;
  let value = 0;
  let scale = 1;
  for (let index = 0; index < MAX_VARINT_BYTES; index += 1) {
    if (at + index >= payload.length) throw new RecordError('the payload ends inside a varint');
    const byte = payload[at + index];
    value += (byte & 0x7f) * scale;
    scale *= 128;
    if (byte < 0x80) {
      checkVarint(value, byte, index);
      cursor.at = at + index + 1;
      return value;
    }
  }
  throw new RecordError('a varint longer than 8 bytes');
}

function checkVarint(value, lastByte, index) {
  const shortest = lastByte !== 0 || index === 0;
  if (!shortest || value > Number.MAX_SAFE_INTEGER) {
    throw new RecordError('a varint over 2^53 - 1 or not in its shortest form');
  }
}
