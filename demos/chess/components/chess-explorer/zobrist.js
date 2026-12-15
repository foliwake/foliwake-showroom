// The 64-bit Polyglot Zobrist key of a chess.js position: the same key the builder (python-chess
// `chess.polyglot.zobrist_hash`) stores, so the browser finds the position's record in the data file.
// The key is two 32-bit halves XORed separately (no BigInt in the hot path) and returned as 16 hex digits.
import { KEYS } from './polyglot-keys.js';

const PIECE_KIND = { p: 0, n: 1, b: 2, r: 3, q: 4, k: 5 };
const CASTLING = { K: 768, Q: 769, k: 770, q: 771 };
const EN_PASSANT = 772;
const WHITE_TO_MOVE = 780;
const FILES = 'abcdefgh';

/** Square name to Polyglot index: a1 = 0, h1 = 7, a8 = 56. */
function squareIndex(name) {
  return FILES.indexOf(name[0]) + 8 * (Number(name[1]) - 1);
}

function pieceIndex({ type, color, square }) {
  return 64 * (PIECE_KIND[type] * 2 + (color === 'w' ? 1 : 0)) + squareIndex(square);
}

/** The Polyglot key of the game's current position, 16 lowercase hex digits. */
export function polyglotKey(game) {
  const key = [0, 0];
  for (const row of game.board()) {
    for (const piece of row) {
      if (piece) xor(key, pieceIndex(piece));
    }
  }
  const [, turn, castling] = game.fen().split(' ');
  for (const right of castling) if (right in CASTLING) xor(key, CASTLING[right]);
  const ep = enPassantFile(game, turn);
  if (ep !== null) xor(key, EN_PASSANT + ep);
  if (turn === 'w') xor(key, WHITE_TO_MOVE);
  return hex(key[0]) + hex(key[1]);
}

/**
 * The file of the en passant square when Polyglot counts it: after a double pawn push, only if a pawn of the side
 * to move stands next to the pushed pawn (legality of the capture does not matter). chess.js writes the square in
 * the FEN only when a capture is legal, so the last move decides, and the FEN only for a game without history.
 */
function enPassantFile(game, turn) {
  const last = game.history({ verbose: true }).at(-1);
  let target = null;
  if (last) {
    if (last.flags.includes('b')) target = last.to[0] + (turn === 'w' ? '6' : '3');
  } else {
    const field = game.fen().split(' ')[3];
    if (field !== '-') target = field;
  }
  if (!target) return null;
  const file = FILES.indexOf(target[0]);
  const pawnRank = turn === 'w' ? '5' : '4';
  for (const side of [file - 1, file + 1]) {
    if (side < 0 || side > 7) continue;
    const piece = game.get(FILES[side] + pawnRank);
    if (piece && piece.type === 'p' && piece.color === turn) return file;
  }
  return null;
}

function xor(key, index) {
  key[0] = (key[0] ^ KEYS[2 * index]) >>> 0;
  key[1] = (key[1] ^ KEYS[2 * index + 1]) >>> 0;
}

function hex(word) {
  return word.toString(16).padStart(8, '0');
}
