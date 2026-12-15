// A line of moves as a link: `#moves=e4.e5.Nf3`. The link is the page's only state, so it reopens a position, and
// the browser's own Back button takes a move back.
import { Chess } from './vendor/chess.js';

const PREFIX = '#moves=';

/** The moves a link names, or none when the link is about something else. */
export function movesOfLink(hash) {
  if (!hash.startsWith(PREFIX)) return [];
  return hash.slice(PREFIX.length).split('.').filter(Boolean);
}

/** The link of a game. Check marks are left out: `#` would be confusing in an address. */
export function linkOfGame(game) {
  return PREFIX + game.history().map((san) => san.replace(/[+#]$/, '')).join('.');
}

/** Plays `moves` from the start. Stops at the first impossible one and returns it as `refused`. */
export function playLine(moves) {
  const game = new Chess();
  for (const san of moves) {
    try {
      game.move(san);
    } catch {
      return { game, refused: san };
    }
  }
  return { game, refused: null };
}

/** Plays a move given by its squares, such as e2e4 or a7a8q. Returns null when it is not possible. */
export function playSquares(game, uci) {
  try {
    return game.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
  } catch {
    return null;
  }
}
