// What the file says about a position: the rows of the table, or why there are none.
import { playSquares } from './line.js';
import { problemOf } from './openings-file.js';
import { polyglotKey } from './zobrist.js';

const gamesOf = ({ white, draws, black }) => white + draws + black;

/** How many games went on from a position, given its moves. */
export const totalGames = (moves) => moves.reduce((sum, move) => sum + gamesOf(move), 0);

/** Each reply with its number of games and the move of chess.js. A move that is not possible here is left out. */
function rowsOf(moves, game) {
  return moves.flatMap((reply) => {
    const move = playSquares(game, reply.uci);
    if (!move) return [];
    game.undo();
    return [{ ...reply, games: gamesOf(reply), move }];
  });
}

/**
 * { status, rows, total }. Status `ready` has rows. `over`: the game has ended. `empty`: nobody went on from here.
 * Another status is a problem of `problemOf`. A lookup that was given up resolves to null.
 */
export async function askFile(file, game, signal) {
  if (game.isGameOver()) return without('over');
  try {
    const moves = await file.movesAt(polyglotKey(game), signal);
    const rows = rowsOf(moves ?? [], game);
    return rows.length > 0 ? { status: 'ready', rows, total: totalGames(rows) } : without('empty');
  } catch (error) {
    return signal.aborted ? null : without(problemOf(error));
  }
}

const without = (status) => ({ status, rows: [], total: 0 });
