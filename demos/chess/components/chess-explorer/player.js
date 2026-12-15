// The reader's moves: squares chosen on the board, and replies chosen in the list. A move changes the address only;
// the lookup follows the address.
import { linkOfGame, playLine, playSquares } from './line.js';
import { askPromotion } from './promotion.js';

export function createPlayer(ctx, states) {
  const game = () => states.line.value.game;
  const movesFrom = (square) => game().moves({ square, verbose: true });
  const goTo = (next) => { location.hash = linkOfGame(next); };

  function play(uci) {
    const { game: next } = playLine(game().history());
    if (playSquares(next, uci)) goTo(next);
  }

  async function move(from, to) {
    const found = movesFrom(from).find((candidate) => candidate.to === to);
    if (!found) return;
    const piece = found.promotion ? await askPromotion(ctx.root.querySelector('.chess-promotion')) : '';
    if (!found.promotion || piece) play(from + to + piece);
  }

  function chooseSquare(square) {
    const from = states.from.value;
    states.focus.value = square;
    states.from.value = from !== square && movesFrom(square).length > 0 ? square : null;
    if (from && from !== square) move(from, square);
  }

  return {
    play,
    move,
    movesFrom,
    chooseSquare,
    back: () => goTo(playLine(game().history().slice(0, -1)).game),
    restart: () => goTo(playLine([]).game),
  };
}
