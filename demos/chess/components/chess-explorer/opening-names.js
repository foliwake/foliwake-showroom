// The openings an author lists on the page, such as "Italian Game: 1. e4 e5 2. Nf3 Nc6 3. Bc4".
import { linkOfGame, playLine } from './line.js';

const MOVE_NUMBER = /\d+\.+/g;

/**
 * { name, text, moves, link }, where `text` is the moves as written. Null when the line is not a name, a colon and
 * possible moves.
 */
export function readOpening(text) {
  const colon = text.indexOf(':');
  const written = text.slice(colon + 1).trim();
  const moves = written.replace(MOVE_NUMBER, ' ').split(/\s+/).filter(Boolean);
  const { game, refused } = playLine(moves);
  if (colon < 1 || moves.length === 0 || refused) return null;
  return { name: text.slice(0, colon).trim(), text: written, moves: game.history(), link: linkOfGame(game) };
}

/** The name of the longest listed opening that the moves begin with, or null. */
export function nameOfLine(openings, moves) {
  const begun = openings.filter((opening) => opening.moves.every((san, ply) => san === moves[ply]));
  return begun.sort((a, b) => b.moves.length - a.moves.length)[0]?.name ?? null;
}
