// The parts of the explorer that need no browser.
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { arrowsOf } from '../components/chess-explorer/arrows.js';
import { linkOfGame, movesOfLink, playLine, playSquares } from '../components/chess-explorer/line.js';
import { nameOfLine, readOpening } from '../components/chess-explorer/opening-names.js';
import { OpeningsFile, problemOf } from '../components/chess-explorer/openings-file.js';
import { IndexedFileError } from '../components/chess-explorer/vendor/foliwake-client.js';
import { describeMove, formatBytes, formatShare, hintFor, monthOfFile } from '../components/chess-explorer/words.js';

const LABELS = {
  p: 'Pawn', n: 'Knight', q: 'Queen', k: 'King', to: 'to', takes: 'takes', check: 'check', mate: 'checkmate',
  becomes: 'becomes a', castlesKingside: 'Castles kingside', castlesQueenside: 'Castles queenside',
};
const t = (key) => LABELS[key];
const gameOf = (text) => playLine(text.split(' ')).game;

test('a link reopens its game, with castling, a capture in passing, check and a promotion', () => {
  const lines = [
    'e4 e5 Nf3 Nc6 Bc4 Bc5 O-O',
    'd4 d5 Nc3 Nc6 Bf4 Bf5 Qd2 Qd7 O-O-O',
    'e4 Nf6 e5 d5 exd6',
    'e4 e5 Qh5 Nc6 Qxf7',
    'h4 g5 hxg5 h6 gxh6 Nf6 h7 Rg8 hxg8=Q',
  ];
  for (const line of lines) {
    const game = gameOf(line);
    assert.equal(game.history().length, line.split(' ').length, line);
    assert.equal(playLine(movesOfLink(linkOfGame(game))).game.fen(), game.fen(), line);
  }
});

test('a link with an impossible move opens the position before it', () => {
  const { game, refused } = playLine(movesOfLink('#moves=e4.e5.Ke3.Nf6'));
  assert.deepEqual([game.history(), refused], [['e4', 'e5'], 'Ke3']);
});

test('another kind of link is the start position', () => {
  for (const hash of ['', '#openings-to-try', '#moves=']) assert.deepEqual(movesOfLink(hash), []);
});

test('squares that are no move are refused', () => assert.equal(playSquares(gameOf('e4'), 'e2e4'), null));

test('an opening is read from its line, and a wrong line is not an opening', () => {
  const opening = readOpening('Italian Game: 1. e4 e5 2. Nf3 Nc6 3. Bc4');
  assert.deepEqual(opening.moves, ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4']);
  assert.equal(opening.link, '#moves=e4.e5.Nf3.Nc6.Bc4');
  for (const text of ['Italian Game', 'Italian Game: 1. e5', ': 1. e4']) assert.equal(readOpening(text), null);
});

test('a line has the name of the longest opening it begins with', () => {
  const openings = ['King pawn: 1. e4', 'Sicilian Defence: 1. e4 c5'].map(readOpening);
  assert.equal(nameOfLine(openings, ['e4', 'c5', 'Nf3']), 'Sicilian Defence');
  assert.equal(nameOfLine(openings, ['e4', 'e5']), 'King pawn');
  assert.equal(nameOfLine(openings, []), null);
});

test('moves in words', () => {
  const words = (line) => describeMove(gameOf(line).history({ verbose: true }).at(-1), t);
  assert.equal(words('e4'), 'Pawn to e4');
  assert.equal(words('e4 e5 Qh5 Nc6 Qxf7'), 'Queen takes f7, check');
  assert.equal(words('f3 e5 g4 Qh4'), 'Queen to h4, checkmate');
  assert.equal(words('e4 e5 Nf3 Nc6 Bc4 Bc5 O-O'), 'Castles kingside');
  assert.equal(words('h4 g5 hxg5 h6 gxh6 Nf6 h7 Rg8 hxg8=N'), 'Pawn takes g8, becomes a knight');
});

test('the month is the one in the name of the file', () => {
  assert.equal(monthOfFile('openings-2013-01.fwix'), 'January 2013');
  assert.equal(monthOfFile('openings.fwix'), null);
  assert.equal(monthOfFile(null), null);
});

test('sizes and shares', () => {
  assert.deepEqual([0, 999, 65_536, 31_468_838, 2_097_361_688].map(formatBytes),
    ['0 B', '999 B', '65.5 kB', '31.5 MB', '2.1 GB']);
  assert.deepEqual([formatShare(1, 1000), formatShare(1, 2), formatShare(0, 5)], ['<1%', '50%', '0%']);
});

const pointsOf = (path) => path.slice(1, -1).split('L').map((point) => point.split(' ').map(Number));
const distance = ([x1, y1], [x2, y2]) => Math.hypot(x2 - x1, y2 - y1);
const noPiece = () => false;

test('arrows: none for rare moves, thicker for more games, the shorter of two on one line drawn last', () => {
  const moves = [['e2e4', 60], ['d2d4', 34], ['e2e3', 5], ['a2a3', 1]].map(([uci, games]) => ({ uci, games }));
  const arrows = arrowsOf(moves, noPiece, false);
  assert.deepEqual(arrows.map(({ uci }) => uci), ['e2e4', 'd2d4', 'e2e3']);
  const thickness = ({ path }) => distance(pointsOf(path)[0], pointsOf(path).at(-1));
  assert.ok(thickness(arrows[0]) > thickness(arrows[1]));
  assert.notEqual(arrows[0].path, arrowsOf(moves, noPiece, true)[0].path);
});

test('an arrow is longer than wide, also for one square and to a piece', () => {
  for (const uci of ['e2e3', 'e1d2', 'g1f3', 'a1h8']) {
    for (const isTaken of [noPiece, () => true]) {
      const [tail, , barb, tip, otherBarb] = pointsOf(arrowsOf([{ uci, games: 1 }], isTaken, false)[0].path);
      assert.ok(distance(tail, tip) > distance(barb, otherBarb) * 1.3, uci);
    }
  }
});

test('without the address of a file the page says so, and nothing is asked for', async () => {
  const error = await new OpeningsFile(undefined).movesAt('463b96181691fc9c').catch((reason) => reason);
  assert.equal(problemOf(error), 'noFile');
  assert.equal(hintFor('noFile'), 'hintNoFile');
  for (const status of ['ready', 'loading', 'offline']) assert.equal(hintFor(status), 'hint');
});

test('every failure of the file is a problem the page has words for; another error is a bug', () => {
  const problem = (code, status) => problemOf(new IndexedFileError(code, '', { status }));
  assert.equal(problem('HTTP'), 'offline');
  assert.equal(problem('HTTP', 404), 'unavailable');
  assert.equal(problem('DAMAGED'), 'damaged');
  assert.equal(problem('FILE_CHANGED'), 'changed');
  assert.throws(() => problemOf(new TypeError('a bug')), TypeError);
});
