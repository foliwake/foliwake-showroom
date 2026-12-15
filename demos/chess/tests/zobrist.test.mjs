// Zobrist parity: the browser's key (zobrist.js over chess.js) equals the builder's (python-chess) after every
// ply of every fixture game (tests/fixtures/zobrist.json, pipeline/make_fixtures.py), and the Polyglot spec vectors.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { polyglotKey } from '../components/chess-explorer/zobrist.js';
import { Chess } from '../components/chess-explorer/vendor/chess.js';

const fixture = JSON.parse(readFileSync(new URL('./fixtures/zobrist.json', import.meta.url), 'utf8'));

const play = (game, uci) => game.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });

test('the Polyglot book format test vectors', () => {
  const vectors = [
    ['', '463b96181691fc9c'],
    ['e2e4', '823c9b50fd114196'],
    ['e2e4 d7d5', '0756b94461c50fb0'],
    ['e2e4 d7d5 e4e5', '662fafb965db29d4'],
    ['e2e4 d7d5 e4e5 f7f5', '22a48b5a8e47ff78'],
    ['e2e4 d7d5 e4e5 f7f5 e1e2', '652a607ca3f242c1'],
    ['e2e4 d7d5 e4e5 f7f5 e1e2 e8f7', '00fdd303c946bdd9'],
    ['a2a4 b7b5 h2h4 b5b4 c2c4', '3c8123ea7b067637'],
    ['a2a4 b7b5 h2h4 b5b4 c2c4 b4c3 a1a3', '5c3f9b829b279560'],
  ];
  for (const [moves, key] of vectors) {
    const game = new Chess();
    for (const uci of moves.split(' ').filter(Boolean)) play(game, uci);
    assert.equal(polyglotKey(game), key, moves || 'start');
  }
});

test(`same key as the builder after every ply of ${fixture.cases.length} games (${fixture.generator})`, () => {
  let plies = 0;
  for (const { moves, keys } of fixture.cases) {
    const game = new Chess();
    assert.equal(polyglotKey(game), keys[0]);
    moves.forEach((uci, ply) => {
      play(game, uci);
      assert.equal(polyglotKey(game), keys[ply + 1], `${moves.slice(0, ply + 1).join(' ')}`);
      plies += 1;
    });
  }
  assert.ok(plies > 3000);
});

test('a position loaded from FEN uses the FEN en passant square', () => {
  const game = new Chess('rnbqkbnr/ppp1p1pp/8/3pPp2/8/8/PPPP1PPP/RNBQKBNR w KQkq f6 0 3');
  assert.equal(polyglotKey(game), '22a48b5a8e47ff78');
});
